const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  userId: {
    type: String, // Firebase UID of the recipient
    required: true,
    index: true
  },
  type: {
    type: String,
    enum: [
      'connection_request',
      'connection_accepted',
      'post_like',
      'post_comment',
      'post_share',
      'message',
      'job_application',
      'job_status_update',
      'mention',
      'profile_view'
    ],
    required: true
  },
  title: {
    type: String,
    required: true
  },
  message: {
    type: String,
    required: true
  },
  actorId: {
    type: String, // Firebase UID of the user who triggered the notification
    required: true
  },
  actorName: String,
  actorAvatar: String,
  relatedId: String, // ID of related entity (post, job, etc.)
  relatedType: {
    type: String,
    enum: ['post', 'job', 'message', 'connection', 'comment']
  },
  actionUrl: String, // URL to navigate when clicked
  isRead: {
    type: Boolean,
    default: false
  },
  readAt: Date,
  metadata: {
    type: Map,
    of: mongoose.Schema.Types.Mixed
  }
}, {
  timestamps: true
});

// Compound indexes for efficient queries
notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, type: 1 });
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 7776000 }); // 90 days TTL

module.exports = mongoose.model('Notification', notificationSchema);
