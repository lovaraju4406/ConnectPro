const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema({
  participants: [{
    type: String, // Firebase UID
    required: true
  }],
  lastMessage: {
    content: String,
    senderId: String,
    timestamp: Date
  },
  unreadCount: {
    type: Map,
    of: Number,
    default: new Map()
  },
  isArchived: {
    type: Map,
    of: Boolean,
    default: new Map()
  }
}, {
  timestamps: true
});

// Ensure only 2 participants and unique conversations
conversationSchema.index({ participants: 1 }, { unique: true });

// Helper method to generate conversation ID
conversationSchema.statics.generateConversationId = function(userId1, userId2) {
  return [userId1, userId2].sort().join('_');
};

module.exports = mongoose.model('Conversation', conversationSchema);
