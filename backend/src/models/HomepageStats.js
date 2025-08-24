const mongoose = require('mongoose');

const HomepageStatsSchema = new mongoose.Schema({
  // Hero Section Stats
  activeHackers: {
    type: Number,
    default: 10000
  },
  labEnvironments: {
    type: Number,
    default: 500
  },
  ctfChallenges: {
    type: Number,
    default: 1200
  },
  heroSuccessRate: {
    type: Number,
    default: 94
  },
  
  // Stats Section Stats
  activeStudents: {
    type: Number,
    default: 7000
  },
  handsOnLabs: {
    type: Number,
    default: 350
  },
  certificatesEarned: {
    type: Number,
    default: 5950
  },
  statsSuccessRate: {
    type: Number,
    default: 65
  },
  
  // Display settings
  isEnabled: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('HomepageStats', HomepageStatsSchema);
