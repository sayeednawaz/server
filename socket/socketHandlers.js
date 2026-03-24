import User from '../models/User.js';
import Message from '../models/Message.js';
import Conversation from '../models/Conversation.js';

export const setupSocket = (io) => {
  io.on('connection', (socket) => {
    console.log('New client connected:', socket.id);

    // User joins with their ID
    socket.on('user_online', async (userId) => {
      socket.join(userId);
      await User.findByIdAndUpdate(userId, {
        isOnline: true,
        lastActive: new Date()
      });
      
      // Broadcast to all connected users
      socket.broadcast.emit('user_status_change', {
        userId,
        isOnline: true
      });
    });

    // Join conversation room
    socket.on('join_conversation', (conversationId) => {
      socket.join(`conversation_${conversationId}`);
    });

    // Leave conversation room
    socket.on('leave_conversation', (conversationId) => {
      socket.leave(`conversation_${conversationId}`);
    });

    // Typing indicator
    socket.on('typing_start', ({ conversationId, userId, userName }) => {
      socket.to(`conversation_${conversationId}`).emit('user_typing', {
        userId,
        userName,
        isTyping: true
      });
    });

    socket.on('typing_stop', ({ conversationId, userId }) => {
      socket.to(`conversation_${conversationId}`).emit('user_typing', {
        userId,
        isTyping: false
      });
    });

    // Message read receipt
    socket.on('message_read', async ({ messageId, conversationId, userId }) => {
      await Message.findByIdAndUpdate(messageId, {
        $addToSet: { readBy: { userId, readAt: new Date() } }
      });
      
      socket.to(`conversation_${conversationId}`).emit('message_read_receipt', {
        messageId,
        userId,
        readAt: new Date()
      });
    });

    // Handle user disconnect
    socket.on('disconnect', async () => {
      console.log('Client disconnected:', socket.id);
      
      // Find user by socket ID (you'd need to store this mapping)
      // For simplicity, we'll update later via heartbeat
    });
  });

  // Periodic status update
  setInterval(async () => {
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    await User.updateMany(
      { lastActive: { $lt: fiveMinutesAgo }, isOnline: true },
      { $set: { isOnline: false } }
    );
  }, 60 * 1000); // Check every minute
};