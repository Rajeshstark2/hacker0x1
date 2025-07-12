const mongoose = require('mongoose');

const GiftSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, required: true },
  cubes: { type: Number, default: 0 },
  xp: { type: Number, default: 0 },
  claimedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  recipients: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  active: { type: Boolean, default: true },
  message: { type: String },
}, { timestamps: true });

module.exports = mongoose.model('Gift', GiftSchema); 