const mongoose = require("mongoose");

const connectionSchema = new mongoose.Schema(
  {
    sender: {
      type:     String,   // firebaseUid of the user who sent the request
      required: true,
      index:    true,
    },
    receiver: {
      type:     String,   // firebaseUid of the user who received the request
      required: true,
      index:    true,
    },
    status: {
      type:    String,
      enum:    ["pending", "accepted", "rejected"],
      default: "pending",
      index:   true,
    },
    message: {
      type:    String,
      default: "",
      maxlength: 300,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for fast lookups
connectionSchema.index({ sender: 1,   receiver: 1 }, { unique: true });
connectionSchema.index({ receiver: 1, status: 1 });
connectionSchema.index({ sender: 1,   status: 1 });

module.exports = mongoose.model("Connection", connectionSchema);