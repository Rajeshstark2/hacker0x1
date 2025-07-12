const mongoose = require('mongoose');

const PremiumPackageSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true,
    unique: true
  },
  name: {
    type: String,
    required: true
  },
  cubes: {
    type: Number,
    required: true,
    min: 1
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  originalPrice: {
    type: Number,
    min: 0
  },
  popular: {
    type: Boolean,
    default: false
  },
  description: {
    type: String,
    required: true
  },
  isActive: {
    type: Boolean,
    default: true
  },
  sortOrder: {
    type: Number,
    default: 0
  }
}, { 
  timestamps: true 
});

// Index for efficient queries
PremiumPackageSchema.index({ id: 1 });
PremiumPackageSchema.index({ isActive: 1, sortOrder: 1 });

module.exports = mongoose.model('PremiumPackage', PremiumPackageSchema); 