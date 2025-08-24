const express = require('express');
const mongoose = require('mongoose');
const auth = require('../middleware/auth');
const Course = require('../models/Course');
const Module = require('../models/Module');
const UserProgress = require('../models/UserProgress');
const Feedback = require('../models/Feedback');
const User = require('../models/User');
const CubeTransaction = require('../models/CubeTransaction');
const router = express.Router();

// Get all courses
router.get('/', async (req, res) => {
  try {
    const { type, level, price, search, sort = 'createdAt', order = 'desc' } = req.query;
    
    let query = {};
    
    // Filter by type
    if (type) {
      query.type = type;
    }
    
    // Filter by level
    if (level) {
      query.level = level;
    }
    
    // Filter by price
    if (price) {
      query.price = price;
    }
    
    // Search functionality
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { instructor: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } }
      ];
    }
    
    // Sorting
    const sortOptions = {};
    sortOptions[sort] = order === 'desc' ? -1 : 1;
    
    const courses = await Course.find(query)
      .sort(sortOptions)
      .limit(parseInt(req.query.limit) || 50)
      .lean();
    
    res.json(courses);
  } catch (err) {
    console.error('Error fetching courses:', err);
    res.status(500).json({ message: 'Server error while fetching courses' });
  }
});

// Get detailed course statistics (for both admin and student)
router.get('/course-stats-detailed', auth, async (req, res) => {
  try {
    // Get all courses with their statistics
    const courses = await Course.find().sort({ createdAt: -1 }).lean();
    
    const courseStats = await Promise.all(courses.map(async (course) => {
      const totalEnrollments = await UserProgress.distinct('userId', { courseId: course._id });
      const completedEnrollments = await UserProgress.distinct('userId', { 
        courseId: course._id, 
        completed: true 
      });
      
      const totalModules = await Module.countDocuments({ courseId: course._id });
      const avgScore = await UserProgress.aggregate([
        { $match: { courseId: course._id } },
        { $group: { _id: null, avgScore: { $avg: '$score' } } }
      ]);
      
      return {
        _id: course._id,
        title: course.title,
        instructor: course.instructor,
        type: course.type,
        level: course.level,
        price: course.price,
        cubeCost: course.cubeCost,
        totalEnrollments: totalEnrollments.length,
        completedEnrollments: completedEnrollments.length,
        completionRate: totalEnrollments.length > 0 ? 
          Math.round((completedEnrollments.length / totalEnrollments.length) * 100) : 0,
        totalModules,
        avgScore: Math.round(avgScore[0]?.avgScore || 0),
        isActive: course.isActive,
        createdAt: course.createdAt
      };
    }));
    res.json(courseStats);
  } catch (err) {
    console.error('Error fetching detailed course stats:', err);
    res.status(500).json({ message: 'Server error while fetching detailed course stats' });
  }
});

// Get course by ID
router.get('/:id', async (req, res) => {
  try {
    const course = await Course.findById(req.params.id).lean();
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    res.json(course);
  } catch (err) {
    console.error('Error fetching course:', err);
    res.status(500).json({ message: 'Server error while fetching course' });
  }
});

// Get course with modules
router.get('/:id/modules', async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    
    const modules = await Module.find({ courseId: req.params.id })
     .sort({ order: 1 })
      .lean();
    res.json({ course, modules });
  } catch (err) {
    console.error('Error fetching course modules:', err);
    res.status(500).json({ message: 'Server error while fetching course modules' });
  }
});

// Get course statistics
router.get('/:id/stats', async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    
    const totalModules = await Module.countDocuments({ courseId: req.params.id });
    const totalEnrollments = await UserProgress.distinct('userId', { courseId: req.params.id });
    const completedEnrollments = await UserProgress.distinct('userId', { 
      courseId: req.params.id, 
      completed: true 
    });
    
    res.json({
      totalModules,
      totalEnrollments: totalEnrollments.length,
      completedEnrollments: completedEnrollments.length,
      completionRate: totalEnrollments.length > 0 ? 
        (completedEnrollments.length / totalEnrollments.length * 100).toFixed(2) : 0
    });
  } catch (err) {
    console.error('Error fetching course stats:', err);
    res.status(500).json({ message: 'Server error while fetching course stats' });
  }
});

// Get trending courses
router.get('/trending/list', async (req, res) => {
  try {
    const courses = await Course.find({ isTrending: true })
      .sort({ createdAt: -1 })
       .limit(6)
      .lean();
    
    res.json(courses);
  } catch (err) {
    console.error('Error fetching trending courses:', err);
    res.status(500).json({ message: 'Server error while fetching trending courses' });
  }
});

// Get new courses
router.get('/new/list', async (req, res) => {
  try {
    const courses = await Course.find({ isNew: true })
      .sort({ createdAt: -1 })
      .limit(6)
      .lean();
    
    res.json(courses);
  } catch (err) {
    console.error('Error fetching new courses:', err);
    res.status(500).json({ message: 'Server error while fetching new courses' });
  }
});

// Get courses by type
router.get('/type/:type', async (req, res) => {
  try {
    const { type } = req.params;
    const { limit = 10 } = req.query;
    
    const courses = await Course.find({ type })
      .sort({ createdAt: -1 })
     .limit(parseInt(limit))
      .lean();
    res.json(courses);
  } catch (err) {
    console.error('Error fetching courses by type:', err);
    res.status(500).json({ message: 'Server error while fetching courses by type' });
  }
});

// Search courses
router.get('/search/query', async (req, res) => {
  try {
    const { q, limit = 20 } = req.query;
    
    if (!q) {
      return res.status(400).json({ message: 'Search query is required' });
    }
    
    const courses = await Course.find({
      $or: [
        { title: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
        { instructor: { $regex: q, $options: 'i' } },
        { tags: { $in: [new RegExp(q, 'i')] } }
      ]
    })
    .sort({ createdAt: -1 })
   .limit(parseInt(limit))
    .lean();
    res.json(courses);
  } catch (err) {
    console.error('Error searching courses:', err);
    res.status(500).json({ message: 'Server error while searching courses' });
  }
});

// Test route to check feedback
router.get('/test-feedback', async (req, res) => {
  try {
    const feedback = await Feedback.find().limit(5);
    res.json({ message: 'Feedback test successful', count: feedback.length, feedback });
  } catch (err) {
    console.error('Feedback test error:', err);
    res.status(500).json({ message: 'Feedback test failed', error: err.message });
  }
});

// Get course ratings
router.get('/:id/ratings', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid course ID' });
    }
    
    // Check if course exists
    const course = await Course.findById(id);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    
    // Get all feedback for this course
    const feedback = await Feedback.find({ courseId: id })
      .populate('userId', 'name username profileImage')
      .sort({ createdAt: -1 });
    
    const total = feedback.length;
    
    // Calculate average rating manually (more reliable)
    let avgRating = 0;
    if (total > 0) {
      const totalRating = feedback.reduce((sum, item) => sum + item.rating, 0);
      avgRating = totalRating / total;
    }
    
    // Return format expected by frontend
    res.json({
      average: avgRating,
      count: total,
      ratings: feedback
    });
  } catch (err) {
    console.error('Error fetching course ratings:', err);
    console.error('Error details:', err.message);
    res.status(500).json({ message: 'Server error while fetching course ratings', error: err.message });
  }
});

// Rate a course
router.post('/:id/rate', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { rating, comment } = req.body;
    
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    }
    
    // Check if user has already rated this course
    const existingRating = await Feedback.findOne({ userId: req.user._id, courseId: id });
    if (existingRating) {
      return res.status(400).json({ message: 'You have already rated this course' });
    }
    
    const feedback = new Feedback({
      userId: req.user._id,
      courseId: id,
      rating,
      comment: comment || ''
    });
    
    await feedback.save();
    
    res.status(201).json({ message: 'Course rated successfully', feedback });
  } catch (err) {
    console.error('Error rating course:', err);
    res.status(500).json({ message: 'Server error while rating course' });
  }
});

// Unlock course
router.post('/:id/unlock', auth, async (req, res) => {
  try {
    const { id } = req.params;
    let { cubes } = req.body;
    cubes = Number(cubes);
    if (!cubes || isNaN(cubes) || cubes <= 0) {
      return res.status(400).json({ message: 'Invalid cubes value' });
    }

    const course = await Course.findById(id);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.cubes < cubes) {
      return res.status(400).json({ message: 'Insufficient cubes' });
    }

    // Deduct cubes
    user.cubes -= cubes;

    // Add to unlockedCourses if not already present
    if (!user.unlockedCourses.map(cid => cid.toString()).includes(id)) {
      user.unlockedCourses.push(id);
    }

    await user.save();

    // Record transaction
    const transaction = new CubeTransaction({
      userId: user._id,
      type: 'spend',
      amount: cubes,
      balanceBefore: user.cubes + cubes,
      balanceAfter: user.cubes,
      description: `Unlocked course: ${course.title}`,
      relatedItem: {
        type: 'course',
        itemId: course._id,
        itemName: course.title
      }
    });
    await transaction.save();

    res.json({ 
      message: 'Course unlocked successfully', 
      newBalance: user.cubes,
      transaction 
    });
  } catch (err) {
    console.error('Error unlocking course:', err);
    res.status(500).json({ message: 'Server error while unlocking course' });
  }
});

// Get all courses with completion and unlock status for the current user
router.get('/user-courses', auth, async (req, res) => {
  try {
    const userId = req.user._id;
    const user = await User.findById(userId);
    const courses = await Course.find({ isActive: true }).sort({ createdAt: -1 });
    const progresses = await UserProgress.find({ userId });
    const progressMap = {};
    progresses.forEach(p => {
      progressMap[p.courseId.toString()] = p;
    });
    const unlockedSet = new Set((user.unlockedCourses || []).map(cid => cid.toString()));
    const result = courses.map(course => {
      const progress = progressMap[course._id.toString()];
      return {
        ...course.toObject(),
        completed: !!progress && (progress.overallProgress === 100 || !!progress.completedAt),
        unlocked: unlockedSet.has(course._id.toString())
      };
    });
    res.json(result);
  } catch (err) {
    console.error('Error fetching user courses with completion:', err);
    res.status(500).json({ message: 'Server error while fetching user courses with completion' });
  }
});

module.exports = router; 
