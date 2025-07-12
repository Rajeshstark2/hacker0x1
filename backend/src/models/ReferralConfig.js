const mongoose = require('mongoose');

const ReferralConfigSchema = new mongoose.Schema({
  cubesForNewUser: {
    type: Number,
    default: 10
  },
  cubesForReferrer: {
    type: Number,
    default: 5
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('ReferralConfig', ReferralConfigSchema); 