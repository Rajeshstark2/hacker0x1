const mongoose = require('mongoose');

const LessonSchema = new mongoose.Schema({
  title: String,
  content: String,
  type: String,
  duration: Number,
  order: Number,
  // Lesson-end question fields
  questionText: { type: String, default: '' },
  correctAnswer: { type: mongoose.Schema.Types.Mixed, default: null },
  explanation: { type: String, default: '' },
  cubeReward: { type: Number, default: 0, min: 0 },
  xpReward: { type: Number, default: 0, min: 0 },
  hint: { type: String, default: '' }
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