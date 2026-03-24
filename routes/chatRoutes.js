import express from 'express';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

// Get or create conversation
router.post('/conversation', async (req, res) => {
  try {
    const { userId } = req.body;
    
    let conversation = await Conversation.findOne({
      participants: { $all: [req.user.id, userId], $size: 2 }
    }).populate('participants', 'name username profilePhoto');
    
    if (!conversation) {
      conversation = await Conversation.create({
        participants: [req.user.id, userId]
      });
      conversation = await conversation.populate('participants', 'name username profilePhoto');
    }
    
    res.json(conversation);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get user conversations
router.get('/conversations', async (req, res) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user.id
    })
      .populate('participants', 'name username profilePhoto isOnline')
      .sort({ updatedAt: -1 });
    
    res.json(conversations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get messages
router.get('/messages/:conversationId', async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { page = 1, limit = 50 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const messages = await Message.find({ conversationId })
      .populate('senderId', 'name username profilePhoto')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    res.json({
      messages: messages.reverse(),
      hasMore: messages.length === parseInt(limit)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Send message
router.post('/messages', async (req, res) => {
  try {
    const { conversationId, text, mediaUrl, mediaType } = req.body;
    
    const message = await Message.create({
      conversationId,
      senderId: req.user.id,
      text,
      mediaUrl,
      mediaType
    });
    
    await Conversation.findByIdAndUpdate(conversationId, {
      lastMessage: {
        text: text || (mediaType ? `📎 ${mediaType}` : ''),
        senderId: req.user.id,
        createdAt: new Date()
      },
      updatedAt: new Date()
    });
    
    const populatedMessage = await message.populate('senderId', 'name username profilePhoto');
    
    res.status(201).json(populatedMessage);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;