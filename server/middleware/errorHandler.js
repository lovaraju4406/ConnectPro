// ─────────────────────────────────────────────────────────────────────────────
// server/middleware/errorHandler.js
// ACTION: CREATE THIS FILE
// PATH: server/middleware/errorHandler.js  (new file in existing middleware/)
// ─────────────────────────────────────────────────────────────────────────────
// Centralized error handling middleware for Express.
// Replaces the inline error handler at the bottom of server/index.js.
//
// Usage in server/index.js:
//   const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
//   // ... all routes ...
//   app.use(notFoundHandler);   // must be AFTER all routes
//   app.use(errorHandler);      // must be LAST
// ─────────────────────────────────────────────────────────────────────────────

const isDev = process.env.NODE_ENV !== "production";

// ── Custom error class ─────────────────────────────────────────────────────
class AppError extends Error {
  constructor(message, statusCode = 500, code = "INTERNAL_ERROR") {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true; // expected errors vs bugs
  }
}

// ── Helper to create common errors quickly ─────────────────────────────────
const createError = {
  notFound: (resource = "Resource") =>
    new AppError(`${resource} not found`, 404, "NOT_FOUND"),
  unauthorized: (msg = "Authentication required") =>
    new AppError(msg, 401, "UNAUTHORIZED"),
  forbidden: (msg = "Access denied") =>
    new AppError(msg, 403, "FORBIDDEN"),
  badRequest: (msg) =>
    new AppError(msg, 400, "BAD_REQUEST"),
  conflict: (msg) =>
    new AppError(msg, 409, "CONFLICT"),
};

// ── 404 handler — place after all routes ──────────────────────────────────
function notFoundHandler(req, res) {
  res.status(404).json({
    error: "Route not found",
    path: req.originalUrl,
    method: req.method,
  });
}

// ── Global error handler — must be the LAST app.use() ─────────────────────
// Express identifies it as an error handler because it has 4 params (err, req, res, next).
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Log every error in dev; log only unexpected errors in prod
  if (isDev || !err.isOperational) {
    console.error("❌ Error:", {
      message: err.message,
      code: err.code,
      stack: isDev ? err.stack : undefined,
      path: req.originalUrl,
      method: req.method,
    });
  }

  // Mongoose: duplicate key (e.g. duplicate email / firebaseUid)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "field";
    return res.status(409).json({
      error: `Duplicate value for ${field}`,
      code: "DUPLICATE_KEY",
    });
  }

  // Mongoose: cast error (e.g. invalid ObjectId format)
  if (err.name === "CastError") {
    return res.status(400).json({
      error: `Invalid ${err.path} value`,
      code: "INVALID_ID",
    });
  }

  // Mongoose: validation error
  if (err.name === "ValidationError") {
    const fields = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return res.status(422).json({
      error: "Validation failed",
      code: "VALIDATION_ERROR",
      fields,
    });
  }

  // JWT errors
  if (err.name === "JsonWebTokenError") {
    return res.status(401).json({ error: "Invalid token", code: "INVALID_TOKEN" });
  }
  if (err.name === "TokenExpiredError") {
    return res.status(401).json({ error: "Token expired", code: "TOKEN_EXPIRED" });
  }

  // Operational errors (created with AppError / createError helpers)
  if (err.isOperational) {
    return res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
    });
  }

  // Unknown / unexpected errors — don't leak details in production
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    error: isDev ? err.message : "Something went wrong. Please try again.",
    code: "INTERNAL_ERROR",
    ...(isDev && { stack: err.stack }),
  });
}

module.exports = { errorHandler, notFoundHandler, AppError, createError };