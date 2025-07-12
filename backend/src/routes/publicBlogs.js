const express = require('express');
const router = express.Router();
const Blog = require('../models/Blog');

// Public: Get all blogs
router.get('/', async (req, res) => {
  try {
    const blogs = await Blog.find().sort({ publishDate: -1 });
    res.json(blogs);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router; 