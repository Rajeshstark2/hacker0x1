const mongoose = require('mongoose');

const AITutorSettingsSchema = new mongoose.Schema({
  freeQueriesPerDay: {
    type: Number,
    default: 3,
    min: 0
  },
  queriesPerCube: {
    type: Number,
    default: 1,
    min: 1
  },
  isEnabled: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('AITutorSettings', AITutorSettingsSchema);
