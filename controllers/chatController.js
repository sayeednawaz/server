import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import User from '../models/User.js';

// @desc    Get or create conversation
// @route   POST /api/chat/conversation
export const getOrCreateConversation = async (req, res) => {
  try {
    const { userId } = req.body;
    
    let conversation = await Conversation.findOne({
      participants: { $all: [req.user.id, userId], $size: 2 },
      isGroupChat: false
    }).populate('participants', 'name username profilePhoto');

    if (!conversation) {
      conversation = await Conversation.create({
        participants: [req.user.id, userId],
        isGroupChat: false
      });
      conversation = await conversation.populate('participants', 'name username profilePhoto');
    }

    res.json(conversation);
  } catch (error) {
    console.error('Get conversation error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get user conversations
// @route   GET /api/chat/conversations
export const getUserConversations = async (req, res) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user.id
    })
      .populate('participants', 'name username profilePhoto isOnline lastActive')
      .sort({ updatedAt: -1 });

    res.json(conversations);
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get messages for conversation
// @route   GET /api/chat/messages/:conversationId
export const getMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { page = 1, limit = 50 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const messages = await Message.find({ conversationId })
      .populate('senderId', 'name username profilePhoto')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Mark messages as read
    await Message.updateMany(
      {
        conversationId,
        senderId: { $ne: req.user.id },
        isRead: false
      },
      {
        $set: { isRead: true },
        $push: {
          readBy: {
            userId: req.user.id,
            readAt: new Date()
          }
        }
      }
    );

    res.json({
      messages: messages.reverse(),
      currentPage: parseInt(page),
      hasMore: messages.length === parseInt(limit)
    });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Send message
// @route   POST /api/chat/messages
export const sendMessage = async (req, res) => {
  try {
    const { conversationId, text, mediaUrl, mediaType, replyTo } = req.body;
    
    let message = await Message.create({
      conversationId,
      senderId: req.user.id,
      text,
      mediaUrl,
      mediaType,
      replyTo
    });

    // Update conversation last message
    await Conversation.findByIdAndUpdate(conversationId, {
      lastMessage: {
        text: text || (mediaType ? `📎 ${mediaType}` : ''),
        senderId: req.user.id,
        createdAt: new Date()
      },
      updatedAt: new Date()
    });

    message = await message.populate('senderId', 'name username profilePhoto');
    
    // Emit socket event
    const io = req.app.get('io');
    const conversation = await Conversation.findById(conversationId);
    conversation.participants.forEach(participantId => {
      io.to(participantId.toString()).emit('new_message', message);
    });

    res.status(201).json(message);
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete message
// @route   DELETE /api/chat/messages/:messageId
export const deleteMessage = async (req, res) => {
  try {
    const message = await Message.findById(req.params.messageId);
    
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    if (message.senderId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    message.isDeleted = true;
    await message.save();

    res.json({ success: true, message: 'Message deleted' });
  } catch (error) {
    console.error('Delete message error:', error);
    res.status(500).json({ message: error.message });
  }
};