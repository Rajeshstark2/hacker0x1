const mongoose = require('mongoose');

const gameSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  slug: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  description: {
    type: String,
    required: true
  },
  difficulty: {
    type: String,
    enum: ['Beginner', 'Intermediate', 'Advanced', 'Expert'],
    default: 'Beginner'
  },
  category: {
    type: String,
    enum: ['Web Security', 'Cryptography', 'Forensics', 'Reverse Engineering', 'OSINT', 'Network Security', 'Malware Analysis', 'Binary Exploitation'],
    required: true
  },
  rewardCubes: {
    type: Number,
    default: 100,
    min: 0
  },
  rewardXP: {
    type: Number,
    default: 500,
    min: 0
  },
  flag: {
    type: String,
    required: true,
    trim: true
  },
  hint: {
    type: String,
    trim: true
  },
  timeLimit: {
    type: Number, // in minutes
    default: 30
  },
  isActive: {
    type: Boolean,
    default: true
  },
  htmlFile: {
    type: String, // path to the HTML file in public/games/[slug]/index.html
    required: true
  },
  tags: [{
    type: String,
    trim: true
  }],
  stats: {
    totalAttempts: {
      type: Number,
      default: 0
    },
    totalCompletions: {
      type: Number,
      default: 0
    },
    averageTime: {
      type: Number, // in minutes
      default: 0
    }
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
});

// Index for efficient queries
gameSchema.index({ slug: 1 });
gameSchema.index({ isActive: 1 });
gameSchema.index({ difficulty: 1 });
gameSchema.index({ category: 1 });

module.exports = mongoose.model('Game', gameSchema); 