const mongoose = require('mongoose');

const connectionSchema = new mongoose.Schema({
  senderId: {
    type: String, // Firebase UID
    required: true
  },
  receiverId: {
    type: String, // Firebase UID
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected', 'blocked'],
    default: 'pending'
  },
  message: {
    type: String,
    maxlength: 300
  },
  acceptedAt: Date,
  rejectedAt: Date
}, {
  timestamps: true
});

// Compound indexes for efficient queries
connectionSchema.index({ senderId: 1, receiverId: 1 }, { unique: true });
connectionSchema.index({ receiverId: 1, status: 1 });
connectionSchema.index({ senderId: 1, status: 1 });

// Helper method to check if users are connected
connectionSchema.statics.areConnected = async function(userId1, userId2) {
  const connection = await this.findOne({
    $or: [
      { senderId: userId1, receiverId: userId2, status: 'accepted' },
      { senderId: userId2, receiverId: userId1, status: 'accepted' }
    ]
  });
  return !!connection;
};

// Helper method to get connection status
connectionSchema.statics.getConnectionStatus = async function(userId1, userId2) {
  const connection = await this.findOne({
    $or: [
      { senderId: userId1, receiverId: userId2 },
      { senderId: userId2, receiverId: userId1 }
    ]
  });
  
  if (!connection) return 'none';
  if (connection.status === 'accepted') return 'connected';
  if (connection.senderId === userId1 && connection.status === 'pending') return 'pending_sent';
  if (connection.receiverId === userId1 && connection.status === 'pending') return 'pending_received';
  return connection.status;
};

module.exports = mongoose.model('Connection', connectionSchema);
