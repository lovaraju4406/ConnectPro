// server/index.js — REPLACE your existing file with this
// PATH: server/index.js

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");
require("dotenv").config();

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 5000;

// ── Middleware imports (safe — won't crash if not installed) ──────────────────
let generalRateLimit, authRateLimit;
try {
  const rl = require("./middleware/rateLimit");
  generalRateLimit = rl.general;
  authRateLimit    = rl.auth;
} catch {
  const passthrough = (_req, _res, next) => next();
  generalRateLimit = passthrough;
  authRateLimit    = passthrough;
}

let errorHandler, notFoundHandler;
try {
  const eh = require("./middleware/errorHandler");
  errorHandler    = eh.errorHandler;
  notFoundHandler = eh.notFoundHandler;
} catch {
  notFoundHandler = (req, res) =>
    res.status(404).json({ error: "Route not found", path: req.originalUrl });
  // eslint-disable-next-line no-unused-vars
  errorHandler = (err, req, res, next) => {
    console.error("Error:", err.message);
    res.status(err.statusCode || 500).json({ error: err.message || "Internal server error" });
  };
}

// ── CORS ──────────────────────────────────────────────────────────────────────
const allowedOrigins = [
  "http://localhost:3000",
  "https://devsync.dev",
  "https://mini-linkedin-platform.vercel.app",
  /\.vercel\.app$/,
];

const io = new Server(server, {
  cors: { origin: allowedOrigins, methods: ["GET", "POST"], credentials: true },
});

app.use(cors({
  origin: allowedOrigins,
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));

// ── Body parsing ──────────────────────────────────────────────────────────────
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// ── Health check ──────────────────────────────────────────────────────────────
app.get("/health", (_req, res) =>
  res.json({
    status: "OK",
    app: "DevSync API",
    version: "2.0.0",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "development",
  })
);

app.get("/", (_req, res) =>
  res.json({ message: "DevSync API is running!", version: "2.0.0" })
);

// ── MongoDB ───────────────────────────────────────────────────────────────────
const connectDB = async () => {
  try {
    const uri = process.env.MONGODB_URI || "mongodb://localhost:27017/devsync";
    await mongoose.connect(uri);
    console.log("✅ MongoDB connected");
  } catch (err) {
    console.error("❌ MongoDB connection error:", err.message);
    setTimeout(connectDB, 5000);
  }
};

// ── Socket.IO ─────────────────────────────────────────────────────────────────
const activeUsers = new Map();

io.on("connection", (socket) => {
  socket.on("join", (userId) => {
    if (!userId) return;
    socket.join(userId);
    activeUsers.set(userId, socket.id);
    socket.emit("connected", { userId, timestamp: new Date() });
  });

  socket.on("typing",      ({ conversationId, userId }) =>
    socket.to(conversationId).emit("user_typing", { userId }));
  socket.on("stop_typing", ({ conversationId, userId }) =>
    socket.to(conversationId).emit("user_stop_typing", { userId }));

  socket.on("disconnect", () => {
    for (const [uid, sid] of activeUsers.entries()) {
      if (sid === socket.id) { activeUsers.delete(uid); break; }
    }
  });
});

app.set("io", io);

// ── Dev request logging ───────────────────────────────────────────────────────
if (process.env.NODE_ENV !== "production") {
  app.use((req, _res, next) => {
    console.log(`${req.method} ${req.path}`);
    next();
  });
}

// ── Rate limiting ─────────────────────────────────────────────────────────────
app.use("/api", generalRateLimit);

// ── Routes ────────────────────────────────────────────────────────────────────
try {
  const usersRouter         = require("./routes/users");
  const postsRouter         = require("./routes/posts");
  const connectionsRouter   = require("./routes/connections");
  const jobsRouter          = require("./routes/jobs");
  const messagesRouter      = require("./routes/messages");
  const notificationsRouter = require("./routes/notifications");

  if (typeof postsRouter.setSocketIO       === "function") postsRouter.setSocketIO(io);
  if (typeof connectionsRouter.setSocketIO === "function") connectionsRouter.setSocketIO(io);

  app.use("/api/users",         usersRouter);
  app.use("/api/posts",         postsRouter);
  app.use("/api/connections",   connectionsRouter);
  app.use("/api/jobs",          jobsRouter);
  app.use("/api/messages",      messagesRouter);
  app.use("/api/notifications", notificationsRouter);

  try {
    const uploadRouter = require("./routes/upload");
    app.use("/api/upload", uploadRouter);
  } catch { /* upload route optional */ }

  console.log("✅ All routes loaded");
} catch (err) {
  console.error("❌ Error loading routes:", err.message);
}

// ── 404 + Error handlers ──────────────────────────────────────────────────────
app.use(notFoundHandler);
app.use(errorHandler);

// ── Start ─────────────────────────────────────────────────────────────────────
connectDB().then(() => {
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 DevSync API running on port ${PORT}`);
    console.log(`📡 Socket.IO enabled`);
    console.log(`❤️  Health: http://localhost:${PORT}/health`);
  });
});

module.exports = { app, server, io };