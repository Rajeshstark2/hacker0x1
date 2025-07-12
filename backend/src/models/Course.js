const mongoose = require('mongoose');

const CourseSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true
  },
  instructor: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  duration: {
    type: String,
    required: true
  },
  xp: {
    type: Number,
    required: true,
    min: 0
  },
  price: {
    type: String,
    enum: ['Free', 'Premium'],
    required: true
  },
  level: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced', 'mission-based'],
    required: true
  },
  tags: [{
    type: String
  }],
  thumbnail: {
    type: String,
    default: ''
  },
  imageUrl: {
    type: String,
    default: ''
  },
  certificate: {
    enabled: {
      type: Boolean,
      default: false
    },
    minScore: {
      type: Number,
      default: 70,
      min: 0,
      max: 100
    },
    templatePath: {
      type: String,
      default: ''
    },
    driveUrl: {
      type: String,
      default: ''
    }
  },
  isNew: {
    type: Boolean,
    default: false
  },
  isTrending: {
    type: Boolean,
    default: false
  },
  cubeCost: {
    type: Number,
    default: 0,
    min: 0
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Course', CourseSchema); 