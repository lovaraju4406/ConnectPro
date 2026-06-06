// PATH: server/routes/users.js — REPLACE entire file
// KEY FIX: All named sub-routes (search, debug, complete-profile)
// MUST be defined BEFORE /:firebaseUid otherwise Express treats
// "search" and "debug" as firebaseUid values → crashes with 500

const express = require("express");
const router  = express.Router();
const User    = require("../models/User");

// ── GET /api/users/test ────────────────────────────────────────────────────────
router.get("/test", (_req, res) => {
  res.json({ message: "Users router working!", timestamp: new Date().toISOString() });
});

// ── GET /api/users/search ─────────────────────────────────────────────────────
// MUST be before /:firebaseUid
router.get("/search", async (req, res) => {
  try {
    const { q, skills, location, limit = 20 } = req.query;

    if (!q || q.trim().length < 1) return res.json([]);

    const query = {
      $or: [
        { name:     { $regex: q.trim(), $options: "i" } },
        { headline: { $regex: q.trim(), $options: "i" } },
        { skills:   { $regex: q.trim(), $options: "i" } },
        { location: { $regex: q.trim(), $options: "i" } },
      ],
    };

    if (skills)   query.skills   = { $in: skills.split(",").map(s => s.trim()) };
    if (location) query.location = { $regex: location.trim(), $options: "i" };

    const users = await User.find(query)
      .select("firebaseUid name headline bio profilePicture skills location")
      .limit(parseInt(limit))
      .lean();

    res.json(users);
  } catch (err) {
    console.error("Search error:", err.message);
    res.status(500).json({ message: err.message });
  }
});

// ── GET /api/users/debug/all ──────────────────────────────────────────────────
// MUST be before /:firebaseUid
router.get("/debug/all", async (_req, res) => {
  try {
    const users = await User.find({})
      .select("firebaseUid name headline email profilePicture skills location")
      .limit(50)
      .lean();
    res.json({ count: users.length, users });
  } catch (err) {
    console.error("Debug all error:", err.message);
    res.status(500).json({ message: err.message });
  }
});

// ── POST /api/users/complete-profile ─────────────────────────────────────────
// MUST be before /:firebaseUid
router.post("/complete-profile", async (req, res) => {
  try {
    const { firebaseUid, name, headline, bio, profilePicture } = req.body;

    if (!firebaseUid) {
      return res.status(400).json({ message: "firebaseUid is required" });
    }

    const user = await User.findOne({ firebaseUid });
    if (!user) return res.status(404).json({ message: "User not found" });

    if (name)           user.name              = name;
    if (headline)       user.headline          = headline;
    if (bio)            user.bio               = bio;
    if (profilePicture) user.profilePicture    = profilePicture;
    user.isProfileComplete = true;

    await user.save();
    res.json(user);
  } catch (err) {
    console.error("Complete profile error:", err.message);
    res.status(400).json({ message: err.message });
  }
});

// ── GET /api/users — list all users ──────────────────────────────────────────
router.get("/", async (_req, res) => {
  try {
    const users = await User.find({})
      .select("firebaseUid name headline bio profilePicture skills location isOpenToWork")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    res.json({ count: users.length, users });
  } catch (err) {
    console.error("List users error:", err.message);
    res.status(500).json({ message: err.message });
  }
});

// ── POST /api/users — create or upsert user ───────────────────────────────────
router.post("/", async (req, res) => {
  try {
    const { firebaseUid, email, name, bio, headline, profilePicture, location } = req.body;

    if (!firebaseUid || !email) {
      return res.status(400).json({ message: "firebaseUid and email are required" });
    }

    let user = await User.findOne({ firebaseUid });

    if (user) {
      // Update only empty fields — don't overwrite existing data
      if (name           && !user.name)           user.name           = name;
      if (profilePicture && !user.profilePicture) user.profilePicture = profilePicture;
      if (bio            !== undefined)            user.bio            = bio || user.bio;
      if (headline       !== undefined)            user.headline       = headline || user.headline;
      if (location       !== undefined)            user.location       = location || user.location;
      await user.save();
      return res.status(200).json(user);
    }

    // Create new user
    user = await User.create({
      firebaseUid,
      email:          email.toLowerCase().trim(),
      name:           name           || email.split("@")[0] || "Developer",
      bio:            bio            || "",
      headline:       headline       || "",
      profilePicture: profilePicture || "",
      location:       location       || "",
    });

    res.status(201).json(user);
  } catch (err) {
    // Duplicate key — user already exists
    if (err.code === 11000) {
      const existing = await User.findOne({ firebaseUid: req.body.firebaseUid }).catch(() => null);
      return res.status(200).json(existing || { message: "User exists" });
    }
    console.error("Create user error:", err.message);
    res.status(400).json({ message: err.message });
  }
});

// ── GET /api/users/:firebaseUid ───────────────────────────────────────────────
// MUST be AFTER all named routes
router.get("/:firebaseUid", async (req, res) => {
  try {
    const user = await User.findOne({ firebaseUid: req.params.firebaseUid })
      .select("-__v")
      .lean();
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    console.error("Get user error:", err.message);
    res.status(500).json({ message: err.message });
  }
});

// ── PUT /api/users/:firebaseUid — update profile ──────────────────────────────
router.put("/:firebaseUid", async (req, res) => {
  try {
    const user = await User.findOne({ firebaseUid: req.params.firebaseUid });
    if (!user) return res.status(404).json({ message: "User not found" });

    const allowed = [
      "name", "headline", "bio", "profilePicture", "location",
      "githubUrl", "portfolioUrl", "twitterUrl", "linkedinUrl",
      "isOpenToWork", "isProfileComplete", "skills", "techStack",
      "phone", "website", "languages",
      "jobTypes", "preferredRoles", "preferredLocations",
      "remotePreference", "salaryMin", "salaryCurrency",
      "experienceYears", "noticePeriod", "currentlyEmployed",
      "notif_connections", "notif_messages", "notif_jobAlerts",
      "notif_profileViews", "notif_weeklyDigest", "notif_emailAlerts",
      "profileVisibility", "showEmail", "showPhone",
      "showProfileViews", "allowConnectionReqs", "showOnlineStatus",
    ];

    allowed.forEach(key => {
      if (req.body[key] !== undefined) user[key] = req.body[key];
    });

    await user.save();
    res.json(user);
  } catch (err) {
    console.error("Update user error:", err.message);
    res.status(400).json({ message: err.message });
  }
});

// ── PUT /api/users/:firebaseUid/skills ────────────────────────────────────────
router.put("/:firebaseUid/skills", async (req, res) => {
  try {
    const { skills } = req.body;
    if (!Array.isArray(skills)) return res.status(400).json({ message: "skills must be array" });

    const user = await User.findOneAndUpdate(
      { firebaseUid: req.params.firebaseUid },
      { skills: skills.slice(0, 50).map(s => String(s).trim()).filter(Boolean) },
      { new: true }
    );
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json({ skills: user.skills });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── POST /api/users/:firebaseUid/experience ───────────────────────────────────
router.post("/:firebaseUid/experience", async (req, res) => {
  try {
    const user = await User.findOne({ firebaseUid: req.params.firebaseUid });
    if (!user) return res.status(404).json({ message: "User not found" });
    user.experience = user.experience || [];
    user.experience.push(req.body);
    await user.save();
    res.status(201).json({ experience: user.experience });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── PUT /api/users/:firebaseUid/experience/:eid ───────────────────────────────
router.put("/:firebaseUid/experience/:eid", async (req, res) => {
  try {
    const user = await User.findOne({ firebaseUid: req.params.firebaseUid });
    if (!user) return res.status(404).json({ message: "User not found" });
    const exp = user.experience?.id(req.params.eid);
    if (!exp) return res.status(404).json({ message: "Experience not found" });
    Object.assign(exp, req.body);
    await user.save();
    res.json({ experience: user.experience });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── DELETE /api/users/:firebaseUid/experience/:eid ────────────────────────────
router.delete("/:firebaseUid/experience/:eid", async (req, res) => {
  try {
    const user = await User.findOne({ firebaseUid: req.params.firebaseUid });
    if (!user) return res.status(404).json({ message: "User not found" });
    user.experience?.pull({ _id: req.params.eid });
    await user.save();
    res.json({ experience: user.experience });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── POST /api/users/:firebaseUid/education ────────────────────────────────────
router.post("/:firebaseUid/education", async (req, res) => {
  try {
    const user = await User.findOne({ firebaseUid: req.params.firebaseUid });
    if (!user) return res.status(404).json({ message: "User not found" });
    user.education = user.education || [];
    user.education.push(req.body);
    await user.save();
    res.status(201).json({ education: user.education });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── PUT /api/users/:firebaseUid/education/:edid ───────────────────────────────
router.put("/:firebaseUid/education/:edid", async (req, res) => {
  try {
    const user = await User.findOne({ firebaseUid: req.params.firebaseUid });
    if (!user) return res.status(404).json({ message: "User not found" });
    const edu = user.education?.id(req.params.edid);
    if (!edu) return res.status(404).json({ message: "Education not found" });
    Object.assign(edu, req.body);
    await user.save();
    res.json({ education: user.education });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── DELETE /api/users/:firebaseUid/education/:edid ────────────────────────────
router.delete("/:firebaseUid/education/:edid", async (req, res) => {
  try {
    const user = await User.findOne({ firebaseUid: req.params.firebaseUid });
    if (!user) return res.status(404).json({ message: "User not found" });
    user.education?.pull({ _id: req.params.edid });
    await user.save();
    res.json({ education: user.education });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── POST /api/users/:firebaseUid/follow ──────────────────────────────────────
router.post("/:firebaseUid/follow", async (req, res) => {
  try {
    const targetUid   = req.params.firebaseUid;
    const followerUid = req.body.followerUid;
    if (!followerUid)              return res.status(400).json({ message: "followerUid required" });
    if (targetUid === followerUid) return res.status(400).json({ message: "Cannot follow yourself" });

    const [target, follower] = await Promise.all([
      User.findOne({ firebaseUid: targetUid }),
      User.findOne({ firebaseUid: followerUid }),
    ]);
    if (!target || !follower) return res.status(404).json({ message: "User not found" });

    if (!target.followers?.includes(followerUid))  {
      target.followers = target.followers || [];
      target.followers.push(followerUid);
    }
    if (!follower.following?.includes(targetUid)) {
      follower.following = follower.following || [];
      follower.following.push(targetUid);
    }

    await Promise.all([target.save(), follower.save()]);
    res.json({ following: true, followerCount: target.followers.length });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── DELETE /api/users/:firebaseUid/follow ────────────────────────────────────
router.delete("/:firebaseUid/follow", async (req, res) => {
  try {
    const targetUid   = req.params.firebaseUid;
    const followerUid = req.body.followerUid;
    if (!followerUid) return res.status(400).json({ message: "followerUid required" });

    const [target, follower] = await Promise.all([
      User.findOne({ firebaseUid: targetUid }),
      User.findOne({ firebaseUid: followerUid }),
    ]);
    if (!target || !follower) return res.status(404).json({ message: "User not found" });

    target.followers   = (target.followers   || []).filter(u => u !== followerUid);
    follower.following = (follower.following || []).filter(u => u !== targetUid);

    await Promise.all([target.save(), follower.save()]);
    res.json({ following: false, followerCount: target.followers.length });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET /api/users/:firebaseUid/followers ────────────────────────────────────
router.get("/:firebaseUid/followers", async (req, res) => {
  try {
    const user = await User.findOne({ firebaseUid: req.params.firebaseUid });
    if (!user) return res.status(404).json({ message: "User not found" });
    const followers = await User.find({ firebaseUid: { $in: user.followers || [] } })
      .select("firebaseUid name headline profilePicture skills").lean();
    res.json({ count: followers.length, followers });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── GET /api/users/:firebaseUid/following ────────────────────────────────────
router.get("/:firebaseUid/following", async (req, res) => {
  try {
    const user = await User.findOne({ firebaseUid: req.params.firebaseUid });
    if (!user) return res.status(404).json({ message: "User not found" });
    const following = await User.find({ firebaseUid: { $in: user.following || [] } })
      .select("firebaseUid name headline profilePicture skills").lean();
    res.json({ count: following.length, following });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ── POST /api/users/:firebaseUid/view ────────────────────────────────────────
router.post("/:firebaseUid/view", async (req, res) => {
  try {
    const { viewerUid } = req.body;
    if (viewerUid && viewerUid === req.params.firebaseUid) {
      return res.json({ ok: true, selfView: true });
    }
    await User.findOneAndUpdate(
      { firebaseUid: req.params.firebaseUid },
      { $inc: { profileViews: 1 } }
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;