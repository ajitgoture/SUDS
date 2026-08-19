const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { Message, Chat } = require('../models/Chat');

module.exports = (io) => {
  // Authentication middleware for Sockets
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.query.token;
      if (!token) {
        return next(new Error('Authentication error: Token missing'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'supersecret_suds_jwt_key_123!');
      
      let user = null;
      if (require('mongoose').connection.readyState === 1) {
        user = await User.findById(decoded.id);
      } else {
        // development fallback
        const authController = require('../controllers/authController');
        if (authController && authController.findUserById) {
           user = await authController.findUserById(decoded.id);
        }
        if (!user) user = { _id: decoded.id, name: 'Mock User', role: 'donor' };
      }

      if (!user) {
        return next(new Error('Authentication error: User not found'));
      }

      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Authentication error: Invalid token'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = socket.user._id.toString();
    console.log(`Socket Client Connected: ${socket.user.name} (${userId})`);

    // Join personal user room explicitly
    socket.join(`user:${userId}`);
    
    // Join role-based room explicitly
    if (socket.user.role) {
      socket.join(socket.user.role);
    }

    // Set online status in Database
    if (require('mongoose').connection.readyState === 1) {
      try {
        await User.findByIdAndUpdate(userId, { onlineStatus: 'online', lastSeen: new Date() });
      } catch (e) {}
    }
    io.emit('userStatusChanged', { userId, status: 'online' });

    // Join Conversation room
    socket.on('joinChat', async (conversationId) => {
      // Basic authorization check: verify user is participant
      try {
        const chat = await Chat.findById(conversationId);
        if (chat && chat.participants.includes(userId)) {
          socket.join(`chat:${conversationId}`);
          console.log(`User ${socket.user.name} joined chat channel: chat:${conversationId}`);
        }
      } catch (e) {
        console.error('Chat join error', e.message);
      }
    });

    // Handle incoming chat message
    socket.on('sendMessage', async ({ conversationId, text, imageUrl, idempotencyKey }) => {
      try {
        const chat = await Chat.findById(conversationId);
        if (!chat || !chat.participants.includes(userId)) return;

        // Idempotency check
        if (idempotencyKey) {
          const existing = await Message.findOne({ idempotencyKey, sender: userId });
          if (existing) return; // already processed
        }

        const message = await Message.create({
          chat: conversationId,
          sender: userId,
          text,
          imageUrl: imageUrl || '',
          status: 'SENT',
          idempotencyKey
        });

        await Chat.findByIdAndUpdate(conversationId, {
          lastMessage: message._id
        });

        const populatedMessage = await Message.findById(message._id)
          .populate('sender', 'name profilePhoto');

        io.to(`chat:${conversationId}`).emit('messageReceived', populatedMessage);

        const recipientId = chat.participants.find(id => id.toString() !== userId);
        if (recipientId) {
          io.to(`user:${recipientId.toString()}`).emit('newChatAlert', {
            chatId: conversationId,
            message: populatedMessage
          });
        }
      } catch (err) {
        console.error('Socket message error:', err.message);
      }
    });

    // Handle read receipts
    socket.on('markMessagesRead', async ({ conversationId }) => {
      try {
        await Message.updateMany({
          chat: conversationId,
          sender: { $ne: userId },
          status: { $ne: 'READ' }
        }, { status: 'READ' });
        socket.to(`chat:${conversationId}`).emit('messagesRead', { conversationId, readerId: userId });
      } catch(e) {}
    });

    // Handle typing state
    socket.on('typingStarted', ({ conversationId }) => {
      socket.to(`chat:${conversationId}`).emit('typingStarted', { conversationId, userId });
    });

    socket.on('typingStopped', ({ conversationId }) => {
      socket.to(`chat:${conversationId}`).emit('typingStopped', { conversationId, userId });
    });

    // Live tracking room authorization
    socket.on('joinTracking', async (donationId) => {
      try {
        const { FoodDonation, ClothesDonation } = require('../models/Donation');
        const food = await FoodDonation.findById(donationId);
        const cloth = await ClothesDonation.findById(donationId);
        const donation = food || cloth;

        if (!donation) return;

        const isAuthorized = 
          donation.donor?.toString() === userId ||
          donation.assignedNgo?.toString() === userId ||
          donation.assignedReceiver?.toString() === userId ||
          socket.user.role === 'admin';

        if (isAuthorized) {
          socket.join(`tracking:${donationId}`);
          console.log(`User ${userId} authorized and subscribed to tracking:${donationId}`);
        } else {
          console.warn(`User ${userId} attempted unauthorized access to tracking:${donationId}`);
        }
      } catch (err) {
        console.error('joinTracking auth error', err.message);
      }
    });

    // Handle live location coordinate broadcasts
    socket.on('updateLocation', async ({ latitude, longitude, donationId }) => {
      try {
        const { FoodDonation, ClothesDonation } = require('../models/Donation');
        const food = await FoodDonation.findById(donationId);
        const cloth = await ClothesDonation.findById(donationId);
        const donation = food || cloth;

        // ONLY assigned NGO can broadcast location for this donation
        if (!donation || donation.assignedNgo?.toString() !== userId) {
          return;
        }

        const coords = [parseFloat(longitude), parseFloat(latitude)];
        
        io.to(`tracking:${donationId}`).emit('locationUpdated', {
          donationId,
          latitude,
          longitude,
          updatedAt: new Date()
        });

        // Throttle DB updates - update only latest position, don't spam histories
        await User.findByIdAndUpdate(userId, {
          location: { type: 'Point', coordinates: coords }
        });
      } catch (err) {
        console.error('Socket location update error:', err.message);
      }
    });

    // Disconnect
    socket.on('disconnect', async () => {
      console.log(`Socket Client Disconnected: ${socket.user.name}`);
      if (require('mongoose').connection.readyState === 1) {
        try {
          await User.findByIdAndUpdate(userId, { onlineStatus: 'offline', lastSeen: new Date() });
        } catch (e) {}
      }
      io.emit('userStatusChanged', { userId, status: 'offline', lastSeen: new Date() });
    });
  });
};
