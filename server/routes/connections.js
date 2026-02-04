const express = require('express');
const router = express.Router();
const Connection = require('../models/Connection');
const User = require('../models/User');
const Notification = require('../models/Notification');

// Send a connection request
router.post('/request', async (req, res) => {
  try {
    const { senderId, receiverId, message } = req.body;

    if (!senderId || !receiverId) {
      return res.status(400).json({ error: 'Sender and receiver IDs are required' });
    }

    if (senderId === receiverId) {
      return res.status(400).json({ error: 'Cannot connect with yourself' });
    }

    // Check if connection already exists
    const existingConnection = await Connection.findOne({
      $or: [
        { senderId, receiverId },
        { senderId: receiverId, receiverId: senderId }
      ]
    });

    if (existingConnection) {
      return res.status(400).json({ 
        error: 'Connection request already exists',
        status: existingConnection.status 
      });
    }

    // Verify both users exist
    const [sender, receiver] = await Promise.all([
      User.findOne({ firebaseUid: senderId }),
      User.findOne({ firebaseUid: receiverId })
    ]);

    if (!sender || !receiver) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Create connection request
    const connection = new Connection({
      senderId,
      receiverId,
      message,
      status: 'pending'
    });

    await connection.save();

    // Create notification for receiver
    const notification = new Notification({
      userId: receiverId,
      type: 'connection_request',
      title: 'New Connection Request',
      message: `${sender.name} wants to connect with you`,
      actorId: senderId,
      actorName: sender.name,
      actorAvatar: sender.profilePicture,
      relatedId: connection._id.toString(),
      relatedType: 'connection',
      actionUrl: `/network/requests`
    });
    await notification.save();

    res.status(201).json({ connection, message: 'Connection request sent' });
  } catch (error) {
    console.error('Error sending connection request:', error);
    res.status(500).json({ error: 'Failed to send connection request' });
  }
});

// Accept a connection request
router.put('/:connectionId/accept', async (req, res) => {
  try {
    const { connectionId } = req.params;
    const { userId } = req.body; // User accepting the request

    const connection = await Connection.findById(connectionId);

    if (!connection) {
      return res.status(404).json({ error: 'Connection request not found' });
    }

    // Verify the user is the receiver
    if (connection.receiverId !== userId) {
      return res.status(403).json({ error: 'Unauthorized to accept this request' });
    }

    if (connection.status !== 'pending') {
      return res.status(400).json({ error: 'Connection request is not pending' });
    }

    connection.status = 'accepted';
    connection.acceptedAt = new Date();
    await connection.save();

    // Create notification for sender
    const receiver = await User.findOne({ firebaseUid: userId });
    const notification = new Notification({
      userId: connection.senderId,
      type: 'connection_accepted',
      title: 'Connection Accepted',
      message: `${receiver.name} accepted your connection request`,
      actorId: userId,
      actorName: receiver.name,
      actorAvatar: receiver.profilePicture,
      relatedId: connectionId,
      relatedType: 'connection',
      actionUrl: `/profile/${userId}`
    });
    await notification.save();

    res.json({ connection, message: 'Connection request accepted' });
  } catch (error) {
    console.error('Error accepting connection:', error);
    res.status(500).json({ error: 'Failed to accept connection' });
  }
});

// Reject a connection request
router.put('/:connectionId/reject', async (req, res) => {
  try {
    const { connectionId } = req.params;
    const { userId } = req.body;

    const connection = await Connection.findById(connectionId);

    if (!connection) {
      return res.status(404).json({ error: 'Connection request not found' });
    }

    if (connection.receiverId !== userId) {
      return res.status(403).json({ error: 'Unauthorized to reject this request' });
    }

    if (connection.status !== 'pending') {
      return res.status(400).json({ error: 'Connection request is not pending' });
    }

    connection.status = 'rejected';
    connection.rejectedAt = new Date();
    await connection.save();

    res.json({ message: 'Connection request rejected' });
  } catch (error) {
    console.error('Error rejecting connection:', error);
    res.status(500).json({ error: 'Failed to reject connection' });
  }
});

// Withdraw a connection request
router.delete('/:connectionId', async (req, res) => {
  try {
    const { connectionId } = req.params;
    const { userId } = req.query;

    const connection = await Connection.findById(connectionId);

    if (!connection) {
      return res.status(404).json({ error: 'Connection request not found' });
    }

    // Only sender can withdraw
    if (connection.senderId !== userId) {
      return res.status(403).json({ error: 'Unauthorized to withdraw this request' });
    }

    await Connection.findByIdAndDelete(connectionId);

    res.json({ message: 'Connection request withdrawn' });
  } catch (error) {
    console.error('Error withdrawing connection:', error);
    res.status(500).json({ error: 'Failed to withdraw connection' });
  }
});

// Remove a connection
router.delete('/remove/:userId/:otherUserId', async (req, res) => {
  try {
    const { userId, otherUserId } = req.params;

    const connection = await Connection.findOneAndDelete({
      $or: [
        { senderId: userId, receiverId: otherUserId, status: 'accepted' },
        { senderId: otherUserId, receiverId: userId, status: 'accepted' }
      ]
    });

    if (!connection) {
      return res.status(404).json({ error: 'Connection not found' });
    }

    res.json({ message: 'Connection removed successfully' });
  } catch (error) {
    console.error('Error removing connection:', error);
    res.status(500).json({ error: 'Failed to remove connection' });
  }
});

// Get all connections for a user
router.get('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { status = 'accepted' } = req.query;

    const connections = await Connection.find({
      $or: [
        { senderId: userId, status },
        { receiverId: userId, status }
      ]
    }).sort({ acceptedAt: -1, createdAt: -1 }).lean();

    // Get details of connected users
    const connectionsWithUsers = await Promise.all(
      connections.map(async (conn) => {
        const otherUserId = conn.senderId === userId ? conn.receiverId : conn.senderId;
        const otherUser = await User.findOne({ firebaseUid: otherUserId })
          .select('name email profilePicture bio headline')
          .lean();
        
        return {
          ...conn,
          user: otherUser
        };
      })
    );

    res.json(connectionsWithUsers);
  } catch (error) {
    console.error('Error fetching connections:', error);
    res.status(500).json({ error: 'Failed to fetch connections' });
  }
});

// Get pending connection requests for a user (received)
router.get('/:userId/requests', async (req, res) => {
  try {
    const { userId } = req.params;

    const requests = await Connection.find({
      receiverId: userId,
      status: 'pending'
    }).sort({ createdAt: -1 }).lean();

    // Get sender details
    const requestsWithSenders = await Promise.all(
      requests.map(async (req) => {
        const sender = await User.findOne({ firebaseUid: req.senderId })
          .select('name email profilePicture bio headline')
          .lean();
        
        return {
          ...req,
          sender
        };
      })
    );

    res.json(requestsWithSenders);
  } catch (error) {
    console.error('Error fetching connection requests:', error);
    res.status(500).json({ error: 'Failed to fetch connection requests' });
  }
});

// Get sent connection requests
router.get('/:userId/sent-requests', async (req, res) => {
  try {
    const { userId } = req.params;

    const requests = await Connection.find({
      senderId: userId,
      status: 'pending'
    }).sort({ createdAt: -1 }).lean();

    // Get receiver details
    const requestsWithReceivers = await Promise.all(
      requests.map(async (req) => {
        const receiver = await User.findOne({ firebaseUid: req.receiverId })
          .select('name email profilePicture bio headline')
          .lean();
        
        return {
          ...req,
          receiver
        };
      })
    );

    res.json(requestsWithReceivers);
  } catch (error) {
    console.error('Error fetching sent requests:', error);
    res.status(500).json({ error: 'Failed to fetch sent requests' });
  }
});

// Get connection status between two users
router.get('/status/:userId/:otherUserId', async (req, res) => {
  try {
    const { userId, otherUserId } = req.params;

    const status = await Connection.getConnectionStatus(userId, otherUserId);

    res.json({ status });
  } catch (error) {
    console.error('Error checking connection status:', error);
    res.status(500).json({ error: 'Failed to check connection status' });
  }
});

// Get suggested connections (people you may know)
router.get('/:userId/suggestions', async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit = 10 } = req.query;

    // Get user's current connections
    const myConnections = await Connection.find({
      $or: [
        { senderId: userId, status: 'accepted' },
        { receiverId: userId, status: 'accepted' }
      ]
    }).lean();

    const connectedUserIds = myConnections.map(conn => 
      conn.senderId === userId ? conn.receiverId : conn.senderId
    );

    // Get pending requests to exclude
    const pendingConnections = await Connection.find({
      $or: [
        { senderId: userId, status: 'pending' },
        { receiverId: userId, status: 'pending' }
      ]
    }).lean();

    const pendingUserIds = pendingConnections.map(conn => 
      conn.senderId === userId ? conn.receiverId : conn.senderId
    );

    // Get second-degree connections (friends of friends)
    const secondDegreeConnections = await Connection.find({
      $or: [
        { senderId: { $in: connectedUserIds }, status: 'accepted' },
        { receiverId: { $in: connectedUserIds }, status: 'accepted' }
      ]
    }).lean();

    const suggestedUserIds = new Set();
    secondDegreeConnections.forEach(conn => {
      const otherUser = connectedUserIds.includes(conn.senderId) ? conn.receiverId : conn.senderId;
      if (otherUser !== userId && 
          !connectedUserIds.includes(otherUser) && 
          !pendingUserIds.includes(otherUser)) {
        suggestedUserIds.add(otherUser);
      }
    });

    // Get user details
    const suggestions = await User.find({
      firebaseUid: { $in: Array.from(suggestedUserIds) }
    })
      .select('firebaseUid name email profilePicture bio headline')
      .limit(parseInt(limit))
      .lean();

    // Calculate mutual connections count
    const suggestionsWithMutuals = await Promise.all(
      suggestions.map(async (user) => {
        const mutualCount = await Connection.countDocuments({
          $or: [
            { 
              senderId: user.firebaseUid, 
              receiverId: { $in: connectedUserIds },
              status: 'accepted'
            },
            { 
              receiverId: user.firebaseUid,
              senderId: { $in: connectedUserIds },
              status: 'accepted'
            }
          ]
        });

        return {
          ...user,
          mutualConnections: mutualCount
        };
      })
    );

    res.json(suggestionsWithMutuals);
  } catch (error) {
    console.error('Error fetching connection suggestions:', error);
    res.status(500).json({ error: 'Failed to fetch connection suggestions' });
  }
});

// Get connection count
router.get('/:userId/count', async (req, res) => {
  try {
    const { userId } = req.params;

    const count = await Connection.countDocuments({
      $or: [
        { senderId: userId, status: 'accepted' },
        { receiverId: userId, status: 'accepted' }
      ]
    });

    res.json({ count });
  } catch (error) {
    console.error('Error fetching connection count:', error);
    res.status(500).json({ error: 'Failed to fetch connection count' });
  }
});

module.exports = router;
