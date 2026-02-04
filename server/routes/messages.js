const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const Conversation = require('../models/Conversation');
const User = require('../models/User');
const Notification = require('../models/Notification');

// Get all conversations for a user
router.get('/conversations/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const conversations = await Conversation.find({
      participants: userId
    }).sort({ 'lastMessage.timestamp': -1 }).lean();

    // Populate other participant details
    const conversationsWithUsers = await Promise.all(
      conversations.map(async (conv) => {
        const otherUserId = conv.participants.find(p => p !== userId);
        const otherUser = await User.findOne({ firebaseUid: otherUserId })
          .select('name email profilePicture bio')
          .lean();
        
        return {
          ...conv,
          otherUser,
          unreadCount: conv.unreadCount?.get(userId) || 0
        };
      })
    );

    res.json(conversationsWithUsers);
  } catch (error) {
    console.error('Error fetching conversations:', error);
    res.status(500).json({ error: 'Failed to fetch conversations' });
  }
});

// Get or create a conversation between two users
router.post('/conversations', async (req, res) => {
  try {
    const { userId1, userId2 } = req.body;

    if (!userId1 || !userId2) {
      return res.status(400).json({ error: 'Both user IDs are required' });
    }

    if (userId1 === userId2) {
      return res.status(400).json({ error: 'Cannot create conversation with yourself' });
    }

    // Sort participants to ensure consistent ordering
    const participants = [userId1, userId2].sort();

    // Check if conversation already exists
    let conversation = await Conversation.findOne({ participants });

    if (!conversation) {
      // Create new conversation
      conversation = new Conversation({
        participants,
        unreadCount: new Map([[userId1, 0], [userId2, 0]]),
        isArchived: new Map([[userId1, false], [userId2, false]])
      });
      await conversation.save();
    }

    // Get other user details
    const otherUserId = participants.find(p => p !== userId1);
    const otherUser = await User.findOne({ firebaseUid: otherUserId })
      .select('name email profilePicture bio')
      .lean();

    res.json({ ...conversation.toObject(), otherUser });
  } catch (error) {
    console.error('Error creating/fetching conversation:', error);
    res.status(500).json({ error: 'Failed to create/fetch conversation' });
  }
});

// Get messages in a conversation
router.get('/conversations/:conversationId/messages', async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { page = 1, limit = 50, userId } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const messages = await Message.find({
      conversationId,
      deletedBy: { $ne: userId }
    })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    // Populate sender details
    const messagesWithSenders = await Promise.all(
      messages.map(async (msg) => {
        const sender = await User.findOne({ firebaseUid: msg.senderId })
          .select('name profilePicture')
          .lean();
        return { ...msg, sender };
      })
    );

    res.json(messagesWithSenders.reverse()); // Return in chronological order
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

// Send a message
router.post('/messages', async (req, res) => {
  try {
    const { senderId, receiverId, content, messageType = 'text', mediaUrl, fileName, fileSize } = req.body;

    if (!senderId || !receiverId || !content) {
      return res.status(400).json({ error: 'Sender, receiver, and content are required' });
    }

    // Generate conversation ID
    const conversationId = [senderId, receiverId].sort().join('_');

    // Create message
    const message = new Message({
      conversationId,
      senderId,
      receiverId,
      content,
      messageType,
      mediaUrl,
      fileName,
      fileSize
    });

    await message.save();

    // Update or create conversation
    const participants = [senderId, receiverId].sort();
    let conversation = await Conversation.findOne({ participants });

    if (!conversation) {
      conversation = new Conversation({
        participants,
        unreadCount: new Map([[senderId, 0], [receiverId, 1]]),
        isArchived: new Map([[senderId, false], [receiverId, false]])
      });
    }

    // Update last message and increment unread count for receiver
    conversation.lastMessage = {
      content: content.substring(0, 100),
      senderId,
      timestamp: new Date()
    };

    const currentUnread = conversation.unreadCount?.get(receiverId) || 0;
    conversation.unreadCount.set(receiverId, currentUnread + 1);

    await conversation.save();

    // Create notification for receiver
    const sender = await User.findOne({ firebaseUid: senderId });
    const notification = new Notification({
      userId: receiverId,
      type: 'message',
      title: 'New Message',
      message: `${sender.name} sent you a message`,
      actorId: senderId,
      actorName: sender.name,
      actorAvatar: sender.profilePicture,
      relatedId: conversationId,
      relatedType: 'message',
      actionUrl: `/messaging/${conversationId}`
    });
    await notification.save();

    // Populate sender details
    const messageWithSender = {
      ...message.toObject(),
      sender: {
        name: sender.name,
        profilePicture: sender.profilePicture
      }
    };

    res.status(201).json(messageWithSender);
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ error: 'Failed to send message' });
  }
});

// Mark messages as read
router.put('/conversations/:conversationId/read', async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { userId } = req.body;

    // Update all unread messages in the conversation
    await Message.updateMany(
      {
        conversationId,
        receiverId: userId,
        isRead: false
      },
      {
        $set: {
          isRead: true,
          readAt: new Date()
        }
      }
    );

    // Reset unread count in conversation
    const participants = conversationId.split('_');
    const conversation = await Conversation.findOne({ participants });
    
    if (conversation) {
      conversation.unreadCount.set(userId, 0);
      await conversation.save();
    }

    res.json({ message: 'Messages marked as read' });
  } catch (error) {
    console.error('Error marking messages as read:', error);
    res.status(500).json({ error: 'Failed to mark messages as read' });
  }
});

// Delete a message
router.delete('/messages/:messageId', async (req, res) => {
  try {
    const { messageId } = req.params;
    const { userId } = req.query;

    const message = await Message.findById(messageId);

    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }

    // Add user to deletedBy array
    if (!message.deletedBy.includes(userId)) {
      message.deletedBy.push(userId);
    }

    // If both users deleted, actually delete the message
    if (message.deletedBy.length >= 2) {
      await Message.findByIdAndDelete(messageId);
    } else {
      await message.save();
    }

    res.json({ message: 'Message deleted successfully' });
  } catch (error) {
    console.error('Error deleting message:', error);
    res.status(500).json({ error: 'Failed to delete message' });
  }
});

// Get unread message count
router.get('/unread-count/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const conversations = await Conversation.find({
      participants: userId
    }).lean();

    let totalUnread = 0;
    conversations.forEach(conv => {
      totalUnread += conv.unreadCount?.get(userId) || 0;
    });

    res.json({ unreadCount: totalUnread });
  } catch (error) {
    console.error('Error fetching unread count:', error);
    res.status(500).json({ error: 'Failed to fetch unread count' });
  }
});

// Archive/Unarchive conversation
router.put('/conversations/:conversationId/archive', async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { userId, archive } = req.body;

    const participants = conversationId.split('_');
    const conversation = await Conversation.findOne({ participants });

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    conversation.isArchived.set(userId, archive);
    await conversation.save();

    res.json({ message: `Conversation ${archive ? 'archived' : 'unarchived'} successfully` });
  } catch (error) {
    console.error('Error archiving conversation:', error);
    res.status(500).json({ error: 'Failed to archive conversation' });
  }
});

module.exports = router;
