const mongoose = require('mongoose');

const CubeTransactionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: ['purchase', 'spend', 'earn', 'refund', 'bonus', 'admin_grant', 'referral_reward'],
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  balanceBefore: {
    type: Number,
    required: true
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
      enum: ['course', 'lab', 'game', 'ai_tutor', 'hint', 'certificate', 'bonus', 'purchase', 'signup', 'referral', 'gift']
    },
    itemId: mongoose.Schema.Types.ObjectId,
    itemName: String
  },
  metadata: {
    paymentMethod: String,
    packageName: String,
    courseTitle: String,
    moduleTitle: String
  }
}, { 
  timestamps: true 
});

// Index for efficient queries
CubeTransactionSchema.index({ userId: 1, createdAt: -1 });
CubeTransactionSchema.index({ type: 1, createdAt: -1 });

module.exports = mongoose.model('CubeTransaction', CubeTransactionSchema); 