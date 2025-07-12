const mongoose = require('mongoose');

const LessonSchema = new mongoose.Schema({
  title: String,
  content: String,
  type: String,
  duration: Number,
  order: Number,
  // Add other lesson fields as needed
}, { _id: false });

const ExamQuestionSchema = new mongoose.Schema({
  question: String,
  type: String,
  options: [String],
  correctAnswer: mongoose.Schema.Types.Mixed,
  explanation: String,
  points: Number
}, { _id: false });

const ExamSchema = new mongoose.Schema({
  title: String,
  description: String,
  type: String,
  passingScore: Number,
  timeLimit: Number,
  questions: [ExamQuestionSchema]
}, { _id: false });

const ModuleSchema = new mongoose.Schema({
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true
  },
  title: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['lesson', 'command', 'drag-drop', 'mcq', 'exam'],
    required: true
  },
  order: {
    type: Number,
    required: true
  },
  description: {
    type: String,
    default: ''
  },
  lessons: [LessonSchema],
  exam: ExamSchema,
  // Deprecated fields (for migration/legacy only):
  questions: { type: Array, select: false },
  mcq: { type: Object, select: false },
  dragItems: { type: Array, select: false },
  correctOrder: { type: Array, select: false },
  content: { type: String, select: false },
  expectedAnswer: { type: String, select: false },
  xpReward: {
    type: Number,
    default: 0,
    min: 0
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Module', ModuleSchema); 