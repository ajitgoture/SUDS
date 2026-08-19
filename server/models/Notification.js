const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  title: {
    type: String,
    required: true
  },
  message: {
    type: String,
    required: true
  },
  isRead: {
    type: Boolean,
    default: false,
    index: true
  },
  category: {
    type: String,
    enum: ['food', 'clothes', 'blood', 'system', 'chat'],
    required: true,
    index: true
  },
  relatedId: {
    type: mongoose.Schema.Types.ObjectId,
    index: true
  },
  idempotencyKey: {
    type: String,
    unique: true,
    sparse: true
  }
}, { timestamps: true });

module.exports = mongoose.model('Notification', NotificationSchema);
