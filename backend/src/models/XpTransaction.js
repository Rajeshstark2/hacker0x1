const mongoose = require('mongoose');

const XpTransactionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: ['earn', 'spend', 'bonus', 'penalty'],
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  balanceBefore: {
    type: Number,
    required: true,
    default: 0
  },
  balanceAfter: {
    type: Number,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  relatedItem: {
    type: {
      type: String,
      enum: ['course', 'module', 'game', 'gift', 'bonus', 'manual'],
      required: false
    },
    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      required: false
    },
    itemName: {
      type: String,
      required: false
    }
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for efficient queries
XpTransactionSchema.index({ userId: 1, timestamp: -1 });
XpTransactionSchema.index({ userId: 1, type: 1 });

module.exports = mongoose.model('XpTransaction', XpTransactionSchema);
