const mongoose = require('mongoose');

const ReferralTierSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  referralsRequired: {
    type: Number,
    required: true
  },
  cubesReward: {
    type: Number,
    required: true
  },
  order: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('ReferralTier', ReferralTierSchema); 