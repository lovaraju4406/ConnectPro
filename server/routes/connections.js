// PATH: server/routes/connections.js — REPLACE entire file

const express = require("express");
const router  = express.Router();
const User    = require("../models/User");

let Connection;
try { Connection = require("../models/Connection"); } catch (e) { console.error("Connection model error:", e.message); }

let io;
function setSocketIO(socketIO) { io = socketIO; }

// ── GET /api/connections/:userId ──────────────────────────────────────────────
router.get("/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    const { status = "accepted" } = req.query;
    if (!Connection) return res.json({ connections: [] });

    const connections = await Connection.find({
      $or: [{ sender: userId }, { receiver: userId }],
      status,
    }).sort({ updatedAt: -1 }).limit(100);

    const populated = await Promise.all(
      connections.map(async (conn) => {
        const otherUid = conn.sender === userId ? conn.receiver : conn.sender;
        const user = await User.findOne({ firebaseUid: otherUid })
          .select("firebaseUid name headline bio profilePicture skills location").lean();
        return { ...conn.toObject(), user };
      })
    );

    res.json({ connections: populated.filter(c => c.user) });
  } catch (err) {
    console.error("connections list error:", err.message);
    res.json({ connections: [] });
  }
});

// ── GET /api/connections/:userId/requests ─────────────────────────────────────
router.get("/:userId/requests", async (req, res) => {
  try {
    const { userId } = req.params;
    if (!Connection) return res.json({ requests: [] });

    const reqs = await Connection.find({
      receiver: userId,
      status:   "pending",
    }).sort({ createdAt: -1 }).limit(50);

    const populated = await Promise.all(
      reqs.map(async (r) => {
        const sender = await User.findOne({ firebaseUid: r.sender })
          .select("firebaseUid name headline bio profilePicture skills location").lean();
        return { ...r.toObject(), sender };
      })
    );

    res.json({ requests: populated.filter(r => r.sender) });
  } catch (err) {
    console.error("requests error:", err.message);
    res.json({ requests: [] });
  }
});

// ── GET /api/connections/:userId/suggestions ──────────────────────────────────
router.get("/:userId/suggestions", async (req, res) => {
  try {
    const { userId } = req.params;
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);

    const excludedUids = new Set([userId]);

    if (Connection) {
      try {
        const existing = await Connection.find({
          $or: [{ sender: userId }, { receiver: userId }],
        }).select("sender receiver");
        existing.forEach(c => { excludedUids.add(c.sender); excludedUids.add(c.receiver); });
      } catch {}
    }

    let mySkills = new Set();
    try {
      const me = await User.findOne({ firebaseUid: userId }).select("skills").lean();
      mySkills = new Set(me?.skills || []);
    } catch {}

    const allUsers = await User.find({ firebaseUid: { $nin: Array.from(excludedUids) } })
      .select("firebaseUid name headline bio profilePicture skills location followers")
      .limit(200).lean();

    const scored = allUsers.map(u => ({
      user: u,
      commonSkills: (u.skills || []).filter(s => mySkills.has(s)).length,
    }));
    scored.sort((a, b) => b.commonSkills - a.commonSkills);

    res.json({ suggestions: scored.slice(0, limit), total: scored.length });
  } catch (err) {
    console.error("suggestions error:", err.message);
    res.json({ suggestions: [], total: 0 });
  }
});

// ── POST /api/connections/request ─────────────────────────────────────────────
router.post("/request", async (req, res) => {
  try {
    if (!Connection) return res.status(503).json({ message: "Connection service unavailable" });
    const { senderId, receiverId } = req.body;

    if (!senderId || !receiverId) return res.status(400).json({ message: "senderId and receiverId required" });
    if (senderId === receiverId)  return res.status(400).json({ message: "Cannot connect with yourself" });

    const existing = await Connection.findOne({
      $or: [
        { sender: senderId, receiver: receiverId },
        { sender: receiverId, receiver: senderId },
      ],
    });
    if (existing) return res.status(409).json({ message: "Connection already exists", status: existing.status });

    const conn = await Connection.create({ sender: senderId, receiver: receiverId, status: "pending" });

    // Notify via socket
    if (io) {
      try {
        const senderUser = await User.findOne({ firebaseUid: senderId }).select("name profilePicture headline").lean();
        io.to(receiverId).emit("connection_request", { connectionId: conn._id, sender: { firebaseUid: senderId, ...senderUser } });
      } catch {}
    }

    res.status(201).json(conn);
  } catch (err) {
    console.error("connection request error:", err.message);
    res.status(500).json({ message: err.message });
  }
});

// ── PUT /api/connections/:connectionId/accept ─────────────────────────────────
// KEY FIX: Also updates followers/following on both users when accepted
router.put("/:connectionId/accept", async (req, res) => {
  try {
    if (!Connection) return res.status(503).json({ message: "Connection service unavailable" });

    const conn = await Connection.findByIdAndUpdate(
      req.params.connectionId,
      { status: "accepted" },
      { new: true }
    );
    if (!conn) return res.status(404).json({ message: "Connection not found" });

    // ── Auto follow each other when connection is accepted ─────────────────
    try {
      const [sender, receiver] = await Promise.all([
        User.findOne({ firebaseUid: conn.sender }),
        User.findOne({ firebaseUid: conn.receiver }),
      ]);

      if (sender && receiver) {
        // sender follows receiver
        if (!sender.following?.includes(conn.receiver)) {
          sender.following = [...(sender.following || []), conn.receiver];
        }
        if (!receiver.followers?.includes(conn.sender)) {
          receiver.followers = [...(receiver.followers || []), conn.sender];
        }
        // receiver follows sender
        if (!receiver.following?.includes(conn.sender)) {
          receiver.following = [...(receiver.following || []), conn.sender];
        }
        if (!sender.followers?.includes(conn.receiver)) {
          sender.followers = [...(sender.followers || []), conn.receiver];
        }
        await Promise.all([sender.save(), receiver.save()]);
      }
    } catch (followErr) {
      console.error("Auto-follow error:", followErr.message);
    }

    // Notify via socket
    if (io) {
      try {
        const receiverUser = await User.findOne({ firebaseUid: conn.receiver }).select("name profilePicture").lean();
        io.to(conn.sender).emit("connection_accepted", {
          connectionId: conn._id,
          acceptedBy: { firebaseUid: conn.receiver, ...receiverUser },
        });
      } catch {}
    }

    res.json(conn);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── PUT /api/connections/:connectionId/reject ─────────────────────────────────
router.put("/:connectionId/reject", async (req, res) => {
  try {
    if (!Connection) return res.status(503).json({ message: "Connection service unavailable" });
    const conn = await Connection.findByIdAndUpdate(
      req.params.connectionId,
      { status: "rejected" },
      { new: true }
    );
    if (!conn) return res.status(404).json({ message: "Connection not found" });
    res.json(conn);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── DELETE /api/connections/remove/:uid1/:uid2 ────────────────────────────────
// KEY FIX: Also removes followers/following on both users when removed
router.delete("/remove/:uid1/:uid2", async (req, res) => {
  try {
    const { uid1, uid2 } = req.params;

    if (Connection) {
      await Connection.deleteMany({
        $or: [
          { sender: uid1, receiver: uid2 },
          { sender: uid2, receiver: uid1 },
        ],
      });
    }

    // ── Auto unfollow each other when connection is removed ────────────────
    try {
      const [user1, user2] = await Promise.all([
        User.findOne({ firebaseUid: uid1 }),
        User.findOne({ firebaseUid: uid2 }),
      ]);

      if (user1) {
        user1.following = (user1.following || []).filter(u => u !== uid2);
        user1.followers = (user1.followers || []).filter(u => u !== uid2);
        await user1.save();
      }
      if (user2) {
        user2.following = (user2.following || []).filter(u => u !== uid1);
        user2.followers = (user2.followers || []).filter(u => u !== uid1);
        await user2.save();
      }
    } catch (unfollowErr) {
      console.error("Auto-unfollow error:", unfollowErr.message);
    }

    res.json({ message: "Connection removed" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET /api/connections/status/:uid1/:uid2 ───────────────────────────────────
router.get("/status/:uid1/:uid2", async (req, res) => {
  try {
    if (!Connection) return res.json({ status: "none" });
    const { uid1, uid2 } = req.params;
    const conn = await Connection.findOne({
      $or: [
        { sender: uid1, receiver: uid2 },
        { sender: uid2, receiver: uid1 },
      ],
    });
    if (!conn) return res.json({ status: "none" });
    res.json({ status: conn.status, connectionId: conn._id, isRequester: conn.sender === uid1 });
  } catch (err) {
    res.json({ status: "none" });
  }
});

module.exports = router;
module.exports.setSocketIO = setSocketIO;