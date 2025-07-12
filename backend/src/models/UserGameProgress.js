const mongoose = require('mongoose');

const userGameProgressSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  gameId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Game',
    required: true
  },
  isCompleted: {
    type: Boolean,
    default: false
  },
  completedAt: {
    type: Date
  },
  timeSpent: {
    type: Number, // in minutes
    default: 0
  },
  attempts: {
    type: Number,
    default: 0
  },
  firstAttemptAt: {
    type: Date
  },
  lastAttemptAt: {
    type: Date
  },
  rewardClaimed: {
    type: Boolean,
    default: false
  },
  cubesEarned: {
    type: Number,
    default: 0
  },
  xpEarned: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Compound index to ensure unique user-game combinations
userGameProgressSchema.index({ userId: 1, gameId: 1 }, { unique: true });
userGameProgressSchema.index({ isCompleted: 1 });
userGameProgressSchema.index({ completedAt: -1 });

module.exports = mongoose.model('UserGameProgress', userGameProgressSchema); 