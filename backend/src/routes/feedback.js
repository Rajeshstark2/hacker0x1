const express = require('express');
const mongoose = require('mongoose');
const Feedback = require('../models/Feedback');
const Course = require('../models/Course');
const User = require('../models/User');
const router = express.Router();

// Submit feedback
router.post('/', async (req, res) => {
  try {
    const { userId, courseId, rating, comment, isAnonymous } = req.body;
    
    if (!userId || !rating || !comment) {
      return res.status(400).json({ message: 'Missing required fields' });
    }
    
    if (rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    }
    
    // Check if user has already submitted feedback for this course
    if (courseId) {
      const existingFeedback = await Feedback.findOne({ userId, courseId });
      if (existingFeedback) {
        return res.status(400).json({ message: 'You have already submitted feedback for this course' });
      }
    }
    
    const feedback = new Feedback({
      userId,
      courseId,
      rating,
      comment,
      isAnonymous: isAnonymous || false
    });
    
    await feedback.save();
    
    res.status(201).json({ message: 'Feedback submitted successfully', feedback });
  } catch (err) {
    console.error('Error submitting feedback:', err);
    res.status(500).json({ message: 'Server error while submitting feedback' });
  }
});

// Get feedback for a course
router.get('/course/:courseId', async (req, res) => {
  try {
    const { courseId } = req.params;
    const { page = 1, limit = 10 } = req.query;
    
    const feedback = await Feedback.find({ courseId })
      .populate('userId', 'name username profileImage')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
       .skip((parseInt(page) - 1) * parseInt(limit))
      .lean();
    
    const total = await Feedback.countDocuments({ courseId });
    
    // Calculate average rating
    const avgRating = await Feedback.aggregate([
      { $match: { courseId: mongoose.Types.ObjectId(courseId) } },
      { $group: { _id: null, avgRating: { $avg: '$rating' } } }
    ]);
    
    res.json({
      feedback,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      },
      avgRating: avgRating[0]?.avgRating || 0
    });
  } catch (err) {
    console.error('Error fetching course feedback:', err);
    res.status(500).json({ message: 'Server error while fetching course feedback' });
  }
});

// Get all feedback (admin only)
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 20, courseId, rating } = req.query;
    
    let query = {};
    if (courseId) query.courseId = courseId;
    if (rating) query.rating = parseInt(rating);
    
    const feedback = await Feedback.find(query)
      .populate('userId', 'name username profileImage')
      .populate('courseId', 'title instructor')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .lean();
    
    const total = await Feedback.countDocuments(query);
    
    res.json({
      feedback,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (err) {
    console.error('Error fetching feedback:', err);
    res.status(500).json({ message: 'Server error while fetching feedback' });
  }
});

// Get feedback statistics
router.get('/stats', async (req, res) => {
  try {
    const totalFeedback = await Feedback.countDocuments();
    const avgRating = await Feedback.aggregate([
      { $group: { _id: null, avgRating: { $avg: '$rating' } } }
    ]);
    
    const ratingDistribution = await Feedback.aggregate([
      { $group: { _id: '$rating', count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);
    
    const recentFeedback = await Feedback.countDocuments({
      createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
    });
    
    res.json({
      totalFeedback,
      avgRating: avgRating[0]?.avgRating || 0,
      ratingDistribution,
      recentFeedback
    });
  } catch (err) {
    console.error('Error fetching feedback stats:', err);
    res.status(500).json({ message: 'Server error while fetching feedback stats' });
  }
});

// Delete feedback (admin only)
router.delete('/:id', async (req, res) => {
  try {
    const feedback = await Feedback.findByIdAndDelete(req.params.id);
    if (!feedback) {
      return res.status(404).json({ message: 'Feedback not found' });
    }
    
    res.json({ message: 'Feedback deleted successfully' });
  } catch (err) {
    console.error('Error deleting feedback:', err);
    res.status(500).json({ message: 'Server error while deleting feedback' });
  }
});

module.exports = router; 
