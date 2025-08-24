const express = require('express');
const mongoose = require('mongoose');
const auth = require('../middleware/auth');
const Module = require('../models/Module');
const Course = require('../models/Course');
const UserProgress = require('../models/UserProgress');
const router = express.Router();

// Get all modules for a course
router.get('/course/:courseId', async (req, res) => {
  try {
    const { courseId } = req.params;
    const modules = await Module.find({ courseId }).sort({ order: 1 });
    // Populate lessons for each module
    const modulesWithLessons = modules.map(m => ({
      ...m.toObject(),
      lessons: m.lessons || []
    }));
    res.json(modulesWithLessons);
  } catch (err) {
    console.error('Error fetching modules:', err);
    res.status(500).json({ message: 'Server error while fetching modules' });
  }
});

// Get module by ID
router.get('/:id', async (req, res) => {
  try {
    const module = await Module.findById(req.params.id)
      .populate('courseId', 'title instructor');
    
    if (!module) {
      return res.status(404).json({ message: 'Module not found' });
    }
    
    res.json(module);
  } catch (err) {
    console.error('Error fetching module:', err);
    res.status(500).json({ message: 'Server error while fetching module' });
  }
});

// Get module with user progress
router.get('/:id/progress/:userId', async (req, res) => {
  try {
    const { id, userId } = req.params;
    
    const module = await Module.findById(id);
    if (!module) {
      return res.status(404).json({ message: 'Module not found' });
    }
    
    const progress = await UserProgress.findOne({
      userId,
      courseId: module.courseId,
      moduleId: id
    });
    
    res.json({ module, progress });
  } catch (err) {
    console.error('Error fetching module progress:', err);
    res.status(500).json({ message: 'Server error while fetching module progress' });
  }
});

// Update module
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    
    const module = await Module.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    );
    
    if (!module) {
      return res.status(404).json({ message: 'Module not found' });
    }
    
    res.json({ message: 'Module updated successfully', module });
  } catch (err) {
    console.error('Error updating module:', err);
    res.status(500).json({ message: 'Server error while updating module' });
  }
});

// Delete module
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const module = await Module.findByIdAndDelete(id);
    if (!module) {
      return res.status(404).json({ message: 'Module not found' });
    }
    
    // Also delete related progress records
    await UserProgress.deleteMany({ moduleId: id });
    
    res.json({ message: 'Module deleted successfully' });
  } catch (err) {
    console.error('Error deleting module:', err);
    res.status(500).json({ message: 'Server error while deleting module' });
  }
});

// Reorder modules
router.put('/course/:courseId/reorder', async (req, res) => {
  try {
    const { courseId } = req.params;
    const { moduleOrders } = req.body; // Array of { moduleId, order }
    
    if (!Array.isArray(moduleOrders)) {
      return res.status(400).json({ message: 'moduleOrders must be an array' });
    }
    
    // Update each module's order
    for (const { moduleId, order } of moduleOrders) {
      await Module.findByIdAndUpdate(moduleId, { order });
    }
    
    res.json({ message: 'Modules reordered successfully' });
  } catch (err) {
    console.error('Error reordering modules:', err);
    res.status(500).json({ message: 'Server error while reordering modules' });
  }
});

// Get module statistics
router.get('/:id/stats', async (req, res) => {
  try {
    const { id } = req.params;
    
    const totalAttempts = await UserProgress.countDocuments({ moduleId: id });
    const completedAttempts = await UserProgress.countDocuments({ 
      moduleId: id, 
      completed: true 
    });
    
    const avgScore = await UserProgress.aggregate([
      { $match: { moduleId: mongoose.Types.ObjectId(id) } },
      { $group: { _id: null, avgScore: { $avg: '$score' } } }
    ]);
    
    const avgAttempts = await UserProgress.aggregate([
      { $match: { moduleId: mongoose.Types.ObjectId(id) } },
      { $group: { _id: null, avgAttempts: { $avg: '$attempts' } } }
    ]);
    
    res.json({
      totalAttempts,
      completedAttempts,
      completionRate: totalAttempts > 0 ? 
        (completedAttempts / totalAttempts * 100).toFixed(2) : 0,
      avgScore: avgScore[0]?.avgScore || 0,
      avgAttempts: avgAttempts[0]?.avgAttempts || 0
    });
  } catch (err) {
    console.error('Error fetching module stats:', err);
    res.status(500).json({ message: 'Server error while fetching module stats' });
  }
});

// Create module
router.post('/', auth, async (req, res) => {
  try {
    const moduleData = req.body;
    
    if (!moduleData.title || !moduleData.courseId) {
      return res.status(400).json({ message: 'Title and courseId are required' });
    }
    
    const module = new Module(moduleData);
    await module.save();
    
    res.status(201).json({ message: 'Module created successfully', module });
  } catch (err) {
    console.error('Error creating module:', err);
    res.status(500).json({ message: 'Server error while creating module' });
  }
});

// Get lesson question
router.get('/:moduleId/lessons/:lessonIndex/question', auth, async (req, res) => {
  try {
    const { moduleId, lessonIndex } = req.params;
    const module = await Module.findById(moduleId);
    if (!module) {
      return res.status(404).json({ message: 'Module not found' });
    }
    const lessonIndexNum = parseInt(lessonIndex);
    if (lessonIndexNum < 0 || lessonIndexNum >= (module.lessons?.length || 0)) {
      return res.status(404).json({ message: 'Lesson not found' });
    }
    const lesson = module.lessons[lessonIndexNum];
    // Shape question for frontend expectations
    const question = (lesson && (lesson.questionText || lesson.correctAnswer || lesson.hint))
      ? {
          text: lesson.questionText,
          answer: lesson.correctAnswer,
          cubeReward: lesson.cubeReward || 0,
          xpReward: lesson.xpReward || 0,
          hint: lesson.hint || '',
          explanation: lesson.explanation || ''
        }
      : null;
    res.json({ question, lesson });
  } catch (err) {
    console.error('Error fetching lesson question:', err);
    res.status(500).json({ message: 'Server error while fetching lesson question' });
  }
});

// Submit lesson answer
router.post('/:moduleId/lessons/:lessonIndex/answer', auth, async (req, res) => {
  try {
    const { moduleId, lessonIndex } = req.params;
    const { answer } = req.body;
    const module = await Module.findById(moduleId);
    if (!module) {
      return res.status(404).json({ message: 'Module not found' });
    }
    const lessonIndexNum = parseInt(lessonIndex);
    if (lessonIndexNum < 0 || lessonIndexNum >= (module.lessons?.length || 0)) {
      return res.status(404).json({ message: 'Lesson not found' });
    }
    const lesson = module.lessons[lessonIndexNum];
    // Use lesson.correctAnswer if present, otherwise null
    const correctAnswer = lesson.correctAnswer ?? null;
    // Always compare by stripping HTML, trimming, and lowercasing (string compare only)
    const normalize = (val) => val === null || val === undefined ? null : String(val).replace(/<[^>]+>/g, '').trim().toLowerCase();
    const correct = normalize(correctAnswer);
    const user = normalize(answer);
    const isCorrect = correct !== null && user !== null && correct === user;

    // If correct, credit user rewards (cubes/xp) with transactions
    let cubesRewarded = 0;
    let xpRewarded = 0;
    if (isCorrect) {
      const User = require('../models/User');
      const CubeTransaction = require('../models/CubeTransaction');
      const XpTransaction = require('../models/XpTransaction');
      const user = await User.findById(req.user._id);
      if (user) {
        // Credit cubes
        const cubeDelta = Number(lesson.cubeReward || 0);
        if (cubeDelta > 0) {
          const before = user.cubes || 0;
          user.cubes = before + cubeDelta;
          await user.save();
          const tx = new CubeTransaction({
            userId: user._id,
            type: 'earn',
            amount: cubeDelta,
            balanceBefore: before,
            balanceAfter: user.cubes,
            description: `Lesson reward for module ${module.title || module._id}`,
            relatedItem: { type: 'course', itemId: module.courseId, itemName: module.title || 'Module' }
          });
          await tx.save();
          cubesRewarded = cubeDelta;
        }
        // Credit XP
        const xpDelta = Number(lesson.xpReward || 0);
        if (xpDelta > 0) {
          const beforeXp = user.xp || 0;
          user.xp = beforeXp + xpDelta;
          await user.save();
          const xpTx = new XpTransaction({
            userId: user._id,
            type: 'earn',
            amount: xpDelta,
            balanceBefore: beforeXp,
            balanceAfter: user.xp,
            description: `Lesson reward for module ${module.title || module._id}`,
            relatedItem: { type: 'module', itemId: module._id, itemName: module.title || 'Module' }
          });
          await xpTx.save();
          xpRewarded = xpDelta;
        }
      }
    }

    // Response aligned to frontend expectations
    res.json({
      correct: isCorrect,
      rewardGiven: isCorrect && (cubesRewarded > 0 || xpRewarded > 0),
      cubesRewarded,
      xpRewarded,
      explanation: lesson.explanation || null
    });
  } catch (err) {
    console.error('Error submitting lesson answer:', err);
    res.status(500).json({ message: 'Server error while submitting lesson answer' });
  }
});

// Add or update lesson-end question
router.put('/:moduleId/lessons/:lessonIndex/question', auth, async (req, res) => {
  try {
    const { moduleId, lessonIndex } = req.params;
    const { text, answer, cubeReward = 0, xpReward = 0, hint = '', explanation = '' } = req.body;

    const module = await Module.findById(moduleId);
    if (!module) return res.status(404).json({ message: 'Module not found' });

    const lessonIndexNum = parseInt(lessonIndex);
    if (lessonIndexNum < 0 || lessonIndexNum >= (module.lessons?.length || 0)) {
      return res.status(404).json({ message: 'Lesson not found' });
    }

    const lesson = module.lessons[lessonIndexNum] || {};
    lesson.questionText = text || '';
    lesson.correctAnswer = answer ?? null;
    lesson.cubeReward = Number(cubeReward) || 0;
    lesson.xpReward = Number(xpReward) || 0;
    lesson.hint = hint || '';
    lesson.explanation = explanation || '';
    module.lessons[lessonIndexNum] = lesson;
    // Ensure Mongoose detects nested changes
    module.markModified('lessons');
    await module.save();

    res.json({ message: 'Lesson question saved', lessonIndex: lessonIndexNum });
  } catch (err) {
    console.error('Error saving lesson question:', err);
    res.status(500).json({ message: 'Server error while saving lesson question' });
  }
});

// Get lesson by index
router.get('/:moduleId/lessons/:lessonIndex', auth, async (req, res) => {
  try {
    const { moduleId, lessonIndex } = req.params;
    const module = await Module.findById(moduleId);
    if (!module) {
      return res.status(404).json({ message: 'Module not found' });
    }
    const lessonIndexNum = parseInt(lessonIndex);
    if (lessonIndexNum < 0 || lessonIndexNum >= (module.lessons?.length || 0)) {
      return res.status(404).json({ message: 'Lesson not found' });
    }
    const lesson = module.lessons[lessonIndexNum];
    res.json({ lesson, moduleId, lessonIndex: lessonIndexNum });
  } catch (err) {
    console.error('Error fetching lesson:', err);
    res.status(500).json({ message: 'Server error while fetching lesson' });
  }
});

// Get all lessons for a module
router.get('/:moduleId/lessons', auth, async (req, res) => {
  try {
    const { moduleId } = req.params;
    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(moduleId)) {
      return res.status(400).json({ message: 'Invalid module ID' });
    }
    const module = await Module.findById(moduleId);
    if (!module) {
      return res.status(404).json({ message: 'Module not found' });
    }
    // Return lessons array or empty array if no lessons
    const lessons = module.lessons || [];
    res.json(lessons);
  } catch (err) {
    console.error('Error fetching lessons:', err);
    res.status(500).json({ message: 'Server error while fetching lessons' });
  }
});

// Add lesson to module
router.post('/:moduleId/lessons', auth, async (req, res) => {
  try {
    const { moduleId } = req.params;
    const lessonData = req.body;
    
    const module = await Module.findById(moduleId);
    if (!module) return res.status(404).json({ message: 'Module not found' });

    if (!module.lessons) module.lessons = [];
    module.lessons.push(lessonData);
    await module.save();

    res.status(201).json({
      message: 'Lesson added successfully',
      lesson: lessonData,
      totalLessons: module.lessons.length
    });
  } catch (err) {
    console.error('Error adding lesson:', err);
    res.status(500).json({ message: 'Server error while adding lesson' });
  }
});

// Update lesson in module
router.put('/:moduleId/lessons/:lessonIndex', auth, async (req, res) => {
  try {
    const { moduleId, lessonIndex } = req.params;
    const lessonData = req.body;
    
    const module = await Module.findById(moduleId);
    if (!module) {
      return res.status(404).json({ message: 'Module not found' });
    }
    
    const lessonIndexNum = parseInt(lessonIndex);
    if (lessonIndexNum < 0 || lessonIndexNum >= (module.lessons?.length || 0)) {
      return res.status(404).json({ message: 'Lesson not found' });
    }
    
    // Update the lesson
    module.lessons[lessonIndexNum] = lessonData;
    await module.save();
    
    res.json({ 
      message: 'Lesson updated successfully', 
      lesson: lessonData
    });
  } catch (err) {
    console.error('Error updating lesson:', err);
    res.status(500).json({ message: 'Server error while updating lesson' });
  }
});

// Delete lesson from module
router.delete('/:moduleId/lessons/:lessonIndex', auth, async (req, res) => {
  try {
    const { moduleId, lessonIndex } = req.params;
    const module = await Module.findById(moduleId);
    if (!module) {
      return res.status(404).json({ message: 'Module not found' });
    }
    const lessonIndexNum = parseInt(lessonIndex);
    if (lessonIndexNum < 0 || lessonIndexNum >= (module.lessons?.length || 0)) {
      return res.status(404).json({ message: 'Lesson not found' });
    }
    // Remove the lesson
    module.lessons.splice(lessonIndexNum, 1);
    await module.save();
    res.json({ 
      message: 'Lesson deleted successfully',
      totalLessons: module.lessons.length
    });
  } catch (err) {
    console.error('Error deleting lesson:', err);
    res.status(500).json({ message: 'Server error while deleting lesson' });
  }
});

// Create sample module
router.post('/sample/:courseId', auth, async (req, res) => {
  try {
    const { courseId } = req.params;
    
    const sampleModule = new Module({
      courseId,
      title: 'Sample Module',
      description: 'This is a sample module',
      type: 'quiz',
      order: 1,
      duration: 15,
      content: {
        questions: [
          {
            question: 'What is the primary goal of cybersecurity?',
            options: [
              'To make systems faster',
              'To protect information and systems from threats',
              'To reduce costs',
              'To improve user experience'
            ],
            correctAnswer: 1,
            explanation: 'Cybersecurity aims to protect information and systems from various threats.'
          }
        ],
        passingScore: 70
      },
      isActive: true
    });
    
    await sampleModule.save();
    
    res.status(201).json({ message: 'Sample module created successfully', module: sampleModule });
  } catch (err) {
    console.error('Error creating sample module:', err);
    res.status(500).json({ message: 'Server error while creating sample module' });
  }
});

// Get modules by course
router.get('/course/:courseId', async (req, res) => {
  try {
    const { courseId } = req.params;
    
    const modules = await Module.find({ courseId, isActive: true })
      .sort({ order: 1 });
    
    res.json(modules);
  } catch (err) {
    console.error('Error fetching course modules:', err);
    res.status(500).json({ message: 'Server error while fetching course modules' });
  }
});

// Get module by ID
router.get('/:id', async (req, res) => {
  try {
    const module = await Module.findById(req.params.id);
    if (!module) {
      return res.status(404).json({ message: 'Module not found' });
    }
    
    res.json(module);
  } catch (err) {
    console.error('Error fetching module:', err);
    res.status(500).json({ message: 'Server error while fetching module' });
  }
});

// Update module
router.put('/:id', auth, async (req, res) => {
  try {
    const moduleData = req.body;
    
    const module = await Module.findByIdAndUpdate(
      req.params.id,
      moduleData,
      { new: true, runValidators: true }
    );
    
    if (!module) {
      return res.status(404).json({ message: 'Module not found' });
    }
    
    res.json({ message: 'Module updated successfully', module });
  } catch (err) {
    console.error('Error updating module:', err);
    res.status(500).json({ message: 'Server error while updating module' });
  }
});

// Delete module
router.delete('/:id', auth, async (req, res) => {
  try {
    const module = await Module.findByIdAndDelete(req.params.id);
    if (!module) {
      return res.status(404).json({ message: 'Module not found' });
    }
    
    res.json({ message: 'Module deleted successfully' });
  } catch (err) {
    console.error('Error deleting module:', err);
    res.status(500).json({ message: 'Server error while deleting module' });
  }
});

// Add or update exam for a module
router.post('/:moduleId/exam', auth, async (req, res) => {
  try {
    const { moduleId } = req.params;
    const examData = req.body;

    const module = await Module.findById(moduleId);
    if (!module) return res.status(404).json({ message: 'Module not found' });

    module.exam = examData;
    await module.save();

    res.status(201).json({
      message: 'Exam added/updated successfully',
      exam: module.exam
    });
  } catch (err) {
    console.error('Error adding/updating exam:', err);
    res.status(500).json({ message: 'Server error while adding/updating exam' });
  }
});

// Get exam for a module
router.get('/:moduleId/exam', auth, async (req, res) => {
  try {
    const { moduleId } = req.params;
    const module = await Module.findById(moduleId);
    if (!module) return res.status(404).json({ message: 'Module not found' });

    res.json(module.exam || null);
  } catch (err) {
    console.error('Error fetching exam:', err);
    res.status(500).json({ message: 'Server error while fetching exam' });
  }
});

module.exports = router; 