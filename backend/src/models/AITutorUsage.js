const mongoose = require('mongoose');

const AITutorUsageSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  date: {
    type: String, // Format: YYYY-MM-DD
    required: true
  },
  freeQueriesUsed: {
    type: Number,
    default: 0,
    min: 0
  },
  paidQueriesUsed: {
    type: Number,
    default: 0,
    min: 0
  },
  totalCubesSpent: {
    type: Number,
    default: 0,
    min: 0
  },
  currentCubeQueries: {
    type: Number,
    default: 0,
    min: 0
  }
}, {
  timestamps: true
});

// Compound index for efficient queries
AITutorUsageSchema.index({ userId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('AITutorUsage', AITutorUsageSchema);
