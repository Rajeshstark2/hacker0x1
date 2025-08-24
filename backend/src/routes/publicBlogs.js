const express = require('express');
const router = express.Router();
const Blog = require('../models/Blog');

// Public: Get all blogs
router.get('/', async (req, res) => {
  try {
     // Add pagination to prevent memory overload
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const blogs = await Blog.find()
      .sort({ publishDate: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();
    res.json(blogs);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router; 
