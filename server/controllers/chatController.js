const { Chat, Message } = require('../models/Chat');
const User = require('../models/User');

// @desc    Get or create conversation thread
// @route   POST /api/chat/conversation
// @access  Private
exports.getOrCreateConversation = async (req, res) => {
  try {
    const { recipientId, type } = req.body;

    if (!recipientId) {
      return res.status(400).json({ success: false, message: 'Recipient ID is required' });
    }

    // Check if chat already exists
    let chat = await Chat.findOne({
      participants: { $all: [req.user.id, recipientId] }
    });

    if (!chat) {
      chat = await Chat.create({
        participants: [req.user.id, recipientId],
        type: type || 'other'
      });
    }

    res.status(200).json({ success: true, chat });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all chat threads for current user
// @route   GET /api/chat
// @access  Private
exports.getChats = async (req, res) => {
  try {
    const chats = await Chat.find({
      participants: req.user.id
    })
      .populate('participants', 'name role onlineStatus lastSeen profilePhoto')
      .populate('lastMessage')
      .sort({ updatedAt: -1 });

    res.status(200).json({ success: true, chats });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get messages in a conversation
// @route   GET /api/chat/:conversationId
// @access  Private
exports.getMessages = async (req, res) => {
  try {
    const messages = await Message.find({
      chat: req.params.conversationId
    })
      .populate('sender', 'name profilePhoto')
      .sort({ createdAt: 1 });

    res.status(200).json({ success: true, messages });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Send manual message (REST fallback)
// @route   POST /api/chat/message
// @access  Private
exports.sendMessage = async (req, res) => {
  try {
    const { conversationId, text, imageUrl } = req.body;

    const message = await Message.create({
      chat: conversationId,
      sender: req.user.id,
      text,
      imageUrl: imageUrl || ''
    });

    // Update last message in Chat
    await Chat.findByIdAndUpdate(conversationId, {
      lastMessage: message._id
    });

    res.status(201).json({ success: true, message });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
