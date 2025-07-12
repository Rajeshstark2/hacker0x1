const mongoose = require('mongoose');

const UserProgressSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true
  },
  moduleId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Module',
    required: true
  },
  completed: {
    type: Boolean,
    default: false
  },
  score: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  attempts: {
    type: Number,
    default: 0
  },
  lastAttempted: {
    type: Date,
    default: Date.now
  },
  lessonProgress: [
    {
      lessonIndex: { type: Number, required: true },
      completed: { type: Boolean, default: false },
      completedAt: { type: Date }
    }
  ]
}, {
  timestamps: true
});

// Compound index for efficient queries
UserProgressSchema.index({ userId: 1, courseId: 1, moduleId: 1 }, { unique: true });

// Static method to check and mark module as completed
UserProgressSchema.statics.checkAndMarkModuleCompleted = async function(userId, courseId, moduleId, moduleLessonsCount, hasExam) {
  const progress = await this.findOne({ userId, courseId, moduleId });
  if (!progress) return;
  // Check if all lessons are completed
  const allLessonsDone = moduleLessonsCount === 0 || (progress.lessonProgress && progress.lessonProgress.length === moduleLessonsCount && progress.lessonProgress.every(lp => lp.completed));
  // Check if exam is required and passed
  const examPassed = hasExam ? (progress.examResult && progress.examResult.passed) : true;
  if (allLessonsDone && examPassed && !progress.completed) {
    progress.completed = true;
    await progress.save();
  }
};

module.exports = mongoose.model('UserProgress', UserProgressSchema); 