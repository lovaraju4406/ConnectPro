// server/services/notificationService.js
const Notification = require('../models/Notification');
const User = require('../models/User');

/**
 * Create and save a notification
 * @param {Object} options - Notification options
 * @param {string} options.userId - Recipient's user ID
 * @param {string} options.type - Notification type
 * @param {string} options.actorId - Actor's user ID (who triggered the action)
 * @param {string} options.relatedId - Related entity ID (post, comment, etc.)
 * @param {string} options.relatedType - Type of related entity
 * @param {Object} options.io - Socket.IO instance (optional)
 * @returns {Promise<Notification>} Created notification
 */
async function createNotification(options) {
  const {
    userId,
    type,
    actorId,
    relatedId,
    relatedType,
    io
  } = options;

  // Don't notify if the actor is the same as the recipient
  if (userId === actorId) {
    return null;
  }

  try {
    // Get actor user details
    const actor = await User.findOne({ firebaseUid: actorId }).select('name profilePicture');
    
    if (!actor) {
      console.error('Actor not found:', actorId);
      return null;
    }

    // Generate notification message based on type
    const { title, message, actionUrl } = generateNotificationContent(
      type,
      actor.name,
      relatedId,
      relatedType
    );

    // Create notification
    const notification = new Notification({
      userId,
      type,
      title,
      message,
      actorId,
      actorName: actor.name,
      actorAvatar: actor.profilePicture || null,
      relatedId,
      relatedType,
      actionUrl,
      isRead: false
    });

    await notification.save();

    // Emit real-time notification via Socket.IO
    if (io) {
      io.to(userId).emit('new_notification', {
        ...notification.toObject(),
        timestamp: new Date()
      });
    }

    return notification;
  } catch (error) {
    console.error('Error creating notification:', error);
    return null;
  }
}

/**
 * Generate notification content based on type
 */
function generateNotificationContent(type, actorName, relatedId, relatedType) {
  const content = {
    post_like: {
      title: 'New Like',
      message: `${actorName} liked your post`,
      actionUrl: `/post/${relatedId}`
    },
    post_comment: {
      title: 'New Comment',
      message: `${actorName} commented on your post`,
      actionUrl: `/post/${relatedId}`
    },
    post_share: {
      title: 'Post Shared',
      message: `${actorName} shared your post`,
      actionUrl: `/post/${relatedId}`
    },
    comment_reply: {
      title: 'New Reply',
      message: `${actorName} replied to your comment`,
      actionUrl: `/post/${relatedId}`
    },
    connection_request: {
      title: 'Connection Request',
      message: `${actorName} wants to connect with you`,
      actionUrl: `/network`
    },
    connection_accepted: {
      title: 'Connection Accepted',
      message: `${actorName} accepted your connection request`,
      actionUrl: `/profile/${relatedId}`
    },
    mention: {
      title: 'You were mentioned',
      message: `${actorName} mentioned you in a post`,
      actionUrl: `/post/${relatedId}`
    },
    profile_view: {
      title: 'Profile View',
      message: `${actorName} viewed your profile`,
      actionUrl: `/profile/${relatedId}`
    },
    job_application: {
      title: 'New Job Application',
      message: `${actorName} applied to your job posting`,
      actionUrl: `/jobs/${relatedId}`
    },
    job_status_update: {
      title: 'Application Status Updated',
      message: `Your application status has been updated`,
      actionUrl: `/jobs/${relatedId}`
    }
  };

  return content[type] || {
    title: 'New Notification',
    message: `${actorName} interacted with your content`,
    actionUrl: '/'
  };
}

/**
 * Mark a notification as read
 */
async function markAsRead(notificationId) {
  try {
    const notification = await Notification.findByIdAndUpdate(
      notificationId,
      {
        isRead: true,
        readAt: new Date()
      },
      { new: true }
    );
    return notification;
  } catch (error) {
    console.error('Error marking notification as read:', error);
    return null;
  }
}

/**
 * Mark all notifications as read for a user
 */
async function markAllAsRead(userId) {
  try {
    await Notification.updateMany(
      { userId, isRead: false },
      {
        isRead: true,
        readAt: new Date()
      }
    );
    return true;
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    return false;
  }
}

/**
 * Get unread notification count for a user
 */
async function getUnreadCount(userId) {
  try {
    const count = await Notification.countDocuments({
      userId,
      isRead: false
    });
    return count;
  } catch (error) {
    console.error('Error getting unread count:', error);
    return 0;
  }
}

/**
 * Delete old read notifications (cleanup task)
 */
async function deleteOldNotifications(daysOld = 90) {
  try {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const result = await Notification.deleteMany({
      isRead: true,
      readAt: { $lt: cutoffDate }
    });

    console.log(`Deleted ${result.deletedCount} old notifications`);
    return result.deletedCount;
  } catch (error) {
    console.error('Error deleting old notifications:', error);
    return 0;
  }
}

module.exports = {
  createNotification,
  markAsRead,
  markAllAsRead,
  getUnreadCount,
  deleteOldNotifications,
  generateNotificationContent
};