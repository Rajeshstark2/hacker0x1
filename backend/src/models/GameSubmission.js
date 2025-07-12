const mongoose = require('mongoose');

const gameSubmissionSchema = new mongoose.Schema({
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
  submittedFlag: {
    type: String,
    required: true,
    trim: true
  },
  isCorrect: {
    type: Boolean,
    required: true
  },
  timeSpent: {
    type: Number, // in minutes
    default: 0
  },
  attemptNumber: {
    type: Number,
    default: 1
  },
  ipAddress: {
    type: String,
    trim: true
  },
  userAgent: {
    type: String,
    trim: true
  }
}, {
  timestamps: true
});

// Index for efficient queries
gameSubmissionSchema.index({ userId: 1, gameId: 1 });
gameSubmissionSchema.index({ isCorrect: 1 });
gameSubmissionSchema.index({ createdAt: -1 });

module.exports = mongoose.model('GameSubmission', gameSubmissionSchema); 