const express = require('express');
const auth = require('../middleware/auth');
const PremiumPackage = require('../models/PremiumPackage');
const Course = require('../models/Course');
const Module = require('../models/Module');
const User = require('../models/User');
const UserProgress = require('../models/UserProgress');
const ReferralTier = require('../models/ReferralTier');
const ReferralConfig = require('../models/ReferralConfig');
const mongoose = require('mongoose');
const router = express.Router();
const Gift = require('../models/Gift');
const CubeTransaction = require('../models/CubeTransaction');
const AITutorSettings = require('../models/AITutorSettings');
const AITutorUsage = require('../models/AITutorUsage');
const HomepageStats = require('../models/HomepageStats');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Multer storage config for certificate templates
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, '../../uploads/certificates'));
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});
const upload = multer({ storage: storage });

// Ensure upload directory exists
const uploadDir = path.join(__dirname, '../../uploads/certificates');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Middleware to check if user is admin
const isAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ message: 'Access denied. Admin privileges required.' });
  }
};

// Apply auth and admin middleware to all routes
router.use(auth);
router.use(isAdmin);

// Premium Package Management Routes

// Get all premium packages
router.get('/premium-packages', async (req, res) => {
  try {
    const packages = await PremiumPackage.find().sort({ sortOrder: 1, createdAt: -1 });
    res.json(packages);
  } catch (err) {
    console.error('Error fetching premium packages:', err);
    res.status(500).json({ message: 'Server error while fetching premium packages' });
  }
});

// Create a new premium package
router.post('/premium-packages', async (req, res) => {
  try {
    const {
      id,
      name,
      cubes,
      price,
      originalPrice,
      popular,
      description,
      isActive,
      sortOrder
    } = req.body;

    // Validation
    if (!id || !name || !cubes || !price || !description) {
      return res.status(400).json({ 
        message: 'Missing required fields: id, name, cubes, price, description' 
      });
    }

    if (cubes < 1) {
      return res.status(400).json({ message: 'Cubes must be at least 1' });
    }

    if (price < 0) {
      return res.status(400).json({ message: 'Price must be a non-negative number' });
    }

    if (originalPrice && originalPrice < 0) {
      return res.status(400).json({ message: 'Original price must be a non-negative number' });
    }

    const packageData = {
      id: id.trim(),
      name: name.trim(),
      cubes: Number(cubes),
      price: Number(price),
      originalPrice: originalPrice ? Number(originalPrice) : undefined,
      popular: Boolean(popular),
      description: description.trim(),
      isActive: isActive !== undefined ? Boolean(isActive) : true,
      sortOrder: sortOrder ? Number(sortOrder) : 0
    };

    const premiumPackage = new PremiumPackage(packageData);
    const savedPackage = await premiumPackage.save();

    res.status(201).json({
      message: 'Premium package created successfully',
      package: savedPackage
    });
  } catch (err) {
    console.error('Error creating premium package:', err);
    if (err.code === 11000) {
      return res.status(400).json({ message: 'Package with this ID already exists' });
    }
    res.status(500).json({ message: 'Server error while creating premium package' });
  }
});

// Update a premium package
router.put('/premium-packages/:id', async (req, res) => {
  try {
    const packageId = req.params.id;
    const updateData = req.body;

    // Validation
    if (updateData.cubes !== undefined && updateData.cubes < 1) {
      return res.status(400).json({ message: 'Cubes must be at least 1' });
    }

    if (updateData.price !== undefined && updateData.price < 0) {
      return res.status(400).json({ message: 'Price must be a non-negative number' });
    }

    if (updateData.originalPrice !== undefined && updateData.originalPrice < 0) {
      return res.status(400).json({ message: 'Original price must be a non-negative number' });
    }

    const updatedPackage = await PremiumPackage.findByIdAndUpdate(
      packageId, 
      updateData, 
      { new: true, runValidators: true }
    );

    if (!updatedPackage) {
      return res.status(404).json({ message: 'Premium package not found' });
    }

    res.json({
      message: 'Premium package updated successfully',
      package: updatedPackage
    });
  } catch (err) {
    console.error('Error updating premium package:', err);
    res.status(500).json({ message: 'Server error while updating premium package' });
  }
});

// Delete a premium package
router.delete('/premium-packages/:id', async (req, res) => {
  try {
    const packageId = req.params.id;
    const deletedPackage = await PremiumPackage.findByIdAndDelete(packageId);

    if (!deletedPackage) {
      return res.status(404).json({ message: 'Premium package not found' });
    }

    res.json({
      message: 'Premium package deleted successfully',
      packageId
    });
  } catch (err) {
    console.error('Error deleting premium package:', err);
    res.status(500).json({ message: 'Server error while deleting premium package' });
  }
});

// Get premium package statistics
router.get('/premium-stats', async (req, res) => {
  try {
    const totalPackages = await PremiumPackage.countDocuments();
    const activePackages = await PremiumPackage.countDocuments({ isActive: true });
    const popularPackages = await PremiumPackage.countDocuments({ popular: true });
    const totalCubes = await PremiumPackage.aggregate([
      { $group: { _id: null, total: { $sum: '$cubes' } } }
    ]);
    const totalValue = await PremiumPackage.aggregate([
      { $group: { _id: null, total: { $sum: '$price' } } }
    ]);

    res.json({
      totalPackages,
      activePackages,
      popularPackages,
      totalCubes: totalCubes[0]?.total || 0,
      totalValue: totalValue[0]?.total || 0
    });
  } catch (err) {
    console.error('Error fetching premium stats:', err);
    res.status(500).json({ message: 'Server error while fetching premium stats' });
  }
});

// Get platform statistics
router.get('/platform-stats', async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalCourses = await Course.countDocuments();
    const totalProgress = await UserProgress.countDocuments();
    const completedCourses = await UserProgress.countDocuments({ completed: true });
    // Recent activity (last 7 days)
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const recentActivity = await UserProgress.countDocuments({
      createdAt: { $gte: sevenDaysAgo }
    });
    // Average progress
    const avgProgressResult = await UserProgress.aggregate([
      { $group: { _id: null, avgScore: { $avg: '$score' } } }
    ]);
    const avgProgress = avgProgressResult[0]?.avgScore || 0;
    // Return as object for frontend compatibility
    res.json({
      totalUsers,
      totalCourses,
      totalProgress,
      completedCourses,
      recentActivity,
      avgProgress: Math.round(avgProgress)
    });
  } catch (err) {
    console.error('Error fetching platform stats:', err);
    res.status(500).json({ message: 'Server error while fetching platform stats' });
  }
});

// Get all courses (admin)
router.get('/courses', async (req, res) => {
  try {
    const courses = await Course.find().sort({ createdAt: -1 });
    res.json(courses);
  } catch (err) {
    console.error('Error fetching courses:', err);
    res.status(500).json({ message: 'Server error while fetching courses' });
  }
});

// Get default cubes for new users
router.get('/default-cubes', async (req, res) => {
  try {
    let config = await ReferralConfig.findOne();
    if (!config) {
      config = new ReferralConfig({ cubesForNewUser: 10, cubesForReferrer: 10 });
      await config.save();
    }
    res.json({ cubesForNewUser: config.cubesForNewUser });
  } catch (err) {
    console.error('Error fetching default cubes:', err);
    res.status(500).json({ message: 'Server error while fetching default cubes' });
  }
});

// Update default cubes for new users
router.put('/default-cubes', async (req, res) => {
  try {
    const { cubesForNewUser } = req.body;
    if (cubesForNewUser < 0) {
      return res.status(400).json({ message: 'Default cubes must be non-negative' });
    }
    const config = await ReferralConfig.findOneAndUpdate(
      {},
      { cubesForNewUser },
      { new: true, upsert: true }
    );
    res.json({ message: 'Default cubes updated successfully', cubesForNewUser: config.cubesForNewUser });
  } catch (err) {
    console.error('Error updating default cubes:', err);
    res.status(500).json({ message: 'Server error while updating default cubes' });
  }
});

// Get referral configuration
router.get('/referral-config', async (req, res) => {
  try {
    const config = await ReferralConfig.findOne();
    res.json(config || { isEnabled: true, signupReward: 20, referralCodeLength: 8, maxReferralsPerUser: 50 });
  } catch (err) {
    console.error('Error fetching referral config:', err);
    res.status(500).json({ message: 'Server error while fetching referral config' });
  }
});

// Update referral configuration
router.put('/referral-config', async (req, res) => {
  try {
    const { isEnabled, signupReward, referralCodeLength, maxReferralsPerUser } = req.body;
    
    let config = await ReferralConfig.findOne();
    if (!config) {
      config = new ReferralConfig();
    }
    
    if (isEnabled !== undefined) config.isEnabled = isEnabled;
    if (signupReward !== undefined) config.signupReward = signupReward;
    if (referralCodeLength !== undefined) config.referralCodeLength = referralCodeLength;
    if (maxReferralsPerUser !== undefined) config.maxReferralsPerUser = maxReferralsPerUser;
    
    await config.save();
    
    res.json({ message: 'Referral configuration updated successfully', config });
  } catch (err) {
    console.error('Error updating referral config:', err);
    res.status(500).json({ message: 'Server error while updating referral config' });
  }
});

// Get referral tiers
router.get('/referral-tiers', async (req, res) => {
  try {
    const tiers = await ReferralTier.find().sort({ minReferrals: 1 });
    res.json(tiers);
  } catch (err) {
    console.error('Error fetching referral tiers:', err);
    res.status(500).json({ message: 'Server error while fetching referral tiers' });
  }
});

// Create referral tier
router.post('/referral-tiers', async (req, res) => {
  try {
    const { name, referralsRequired, cubesReward, order } = req.body;
    
    if (!name || referralsRequired === undefined || cubesReward === undefined) {
      return res.status(400).json({ message: 'Missing required fields' });
    }
    
    const tier = new ReferralTier({
      name,
      referralsRequired,
      cubesReward,
      order
    });
    
    await tier.save();
    
    res.status(201).json({ message: 'Referral tier created successfully', tier });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: 'Server error' });
  }
});

// Update referral tier
router.put('/referral-tiers/:id', async (req, res) => {
  try {
    const { name, referralsRequired, cubesReward, order } = req.body;
    
    const tier = await ReferralTier.findByIdAndUpdate(
      req.params.id,
      { name, referralsRequired, cubesReward, order },
      { new: true, runValidators: true }
    );
    
    if (!tier) {
      return res.status(404).json({ message: 'Referral tier not found' });
    }
    
    res.json({ message: 'Referral tier updated successfully', tier });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete referral tier
router.delete('/referral-tiers/:id', async (req, res) => {
  try {
    const tier = await ReferralTier.findByIdAndDelete(req.params.id);
    
    if (!tier) {
      return res.status(404).json({ message: 'Referral tier not found' });
    }
    
    res.json({ message: 'Referral tier deleted successfully' });
  } catch (err) {
    console.error('Error deleting referral tier:', err);
    res.status(500).json({ message: 'Server error while deleting referral tier' });
  }
});

// Get all users (admin)
router.get('/users', async (req, res) => {
  try {
    const { page = 1, limit = 20, search, role } = req.query;
    
    let query = {};
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { username: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }
    if (role) query.role = role;
    
    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));
    
    const total = await User.countDocuments(query);
    
    res.json(users);
  } catch (err) {
    console.error('Error fetching users:', err);
    res.status(500).json({ message: 'Server error while fetching users' });
  }
});

// Get user by ID (admin)
router.get('/users/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    res.json(user);
  } catch (err) {
    console.error('Error fetching user:', err);
    res.status(500).json({ message: 'Server error while fetching user' });
  }
});

// Update user (admin)
router.put('/users/:id', async (req, res) => {
  try {
    const { name, username, email, role, isActive, cubes } = req.body;
    const updateData = {};
    
    if (name !== undefined) updateData.name = name;
    if (username !== undefined) updateData.username = username;
    if (email !== undefined) updateData.email = email;
    if (role !== undefined) updateData.role = role;
    if (isActive !== undefined) updateData.isActive = isActive;
    if (cubes !== undefined) updateData.cubes = cubes;
    
    const user = await User.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    res.json({ message: 'User updated successfully', user });
  } catch (err) {
    console.error('Error updating user:', err);
    if (err.code === 11000) {
      return res.status(400).json({ message: 'Username or email already exists' });
    }
    res.status(500).json({ message: 'Server error while updating user' });
  }
});

// Delete user (admin)
router.delete('/users/:id', async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Also delete related data
    await CubeTransaction.deleteMany({ userId: req.params.id });
    await UserProgress.deleteMany({ userId: req.params.id });
    // Add other cleanup as needed
    
    res.json({ message: 'User deleted successfully' });
  } catch (err) {
    console.error('Error deleting user:', err);
    res.status(500).json({ message: 'Server error while deleting user' });
  }
});

// Course Management Routes

// Create a new course (admin only)
router.post('/create-course', async (req, res) => {
  try {
    const {
      title,
      instructor,
      description,
      duration,
      xp,
      price,
      level,
      type,
      tags,
      thumbnail,
      imageUrl,
      certificate,
      isNew,
      isTrending,
      cubeCost
    } = req.body;

    // Validation
    if (!title || !instructor || !description || !duration || !xp || !price || !level || !type) {
      return res.status(400).json({ 
        message: 'Missing required fields: title, instructor, description, duration, xp, price, level, type' 
      });
    }

    if (xp < 0) {
      return res.status(400).json({ message: 'XP must be a positive number' });
    }

    if (!['Free', 'Premium'].includes(price)) {
      return res.status(400).json({ message: 'Price must be either "Free" or "Premium"' });
    }

    if (!['beginner', 'intermediate', 'advanced', 'mission-based'].includes(type)) {
      return res.status(400).json({ 
        message: 'Type must be one of: beginner, intermediate, advanced, mission-based' 
      });
    }

    // Certificate validation
    if (certificate && certificate.enabled) {
      if (typeof certificate.minScore !== 'number' || certificate.minScore < 0 || certificate.minScore > 100) {
        return res.status(400).json({ 
          message: 'Certificate minimum score must be a number between 0 and 100' 
        });
      }
    }

    // Validate cubeCost if provided - convert to number first
    let normalizedCubeCost = 0;
    if (cubeCost !== undefined) {
      console.log('Received cubeCost:', cubeCost, 'Type:', typeof cubeCost);
      const parsedCubeCost = Number(cubeCost);
      console.log('Parsed cubeCost:', parsedCubeCost, 'IsNaN:', isNaN(parsedCubeCost));
      if (isNaN(parsedCubeCost) || parsedCubeCost < 0) {
        return res.status(400).json({ message: 'cubeCost must be a non-negative number' });
      }
      normalizedCubeCost = parsedCubeCost;
    }

    const courseData = {
      title: title.trim(),
      instructor: instructor.trim(),
      description: description.trim(),
      duration: duration.trim(),
      xp: Number(xp),
      // Ensure price aligns with cubeCost: any cubeCost > 0 implies Premium
      price: normalizedCubeCost > 0 ? 'Premium' : price,
      level: level.trim(),
      type,
      tags: Array.isArray(tags) ? tags : (tags ? tags.split(',').map(t => t.trim()).filter(Boolean) : []),
      thumbnail: thumbnail || '',
      imageUrl: imageUrl || '',
      certificate: certificate || { enabled: false, minScore: 70 },
      isNew: Boolean(isNew),
      isTrending: Boolean(isTrending),
      cubeCost: normalizedCubeCost
    };

    console.log('Course creation - Final courseData:', courseData);
    console.log('Course creation - Certificate data:', courseData.certificate);
    
    const course = new Course(courseData);
    const savedCourse = await course.save();

    res.status(201).json({
      message: 'Course created successfully',
      course: savedCourse
    });
  } catch (err) {
    console.error('Error creating course:', err);
    if (err.code === 11000) {
      return res.status(400).json({ message: 'Course with this title already exists' });
    }
    res.status(500).json({ message: 'Server error while creating course' });
  }
});

// Update a course (admin only)
router.put('/update-course/:id', async (req, res) => {
  try {
    const courseId = req.params.id;
    const updateData = req.body;

    // Preserve certificate.templatePath if not provided
    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });
    if (course.certificate && course.certificate.templatePath && (!updateData.certificate || !updateData.certificate.templatePath)) {
      updateData.certificate = {
        ...updateData.certificate,
        templatePath: course.certificate.templatePath
      };
    }

    // Validation
    if (updateData.xp !== undefined && updateData.xp < 0) {
      return res.status(400).json({ message: 'XP must be a positive number' });
    }

    if (updateData.price && !['Free', 'Premium'].includes(updateData.price)) {
      return res.status(400).json({ message: 'Price must be either "Free" or "Premium"' });
    }

    if (updateData.type && !['beginner', 'intermediate', 'advanced', 'mission-based'].includes(updateData.type)) {
      return res.status(400).json({ 
        message: 'Type must be one of: beginner, intermediate, advanced, mission-based' 
      });
    }

    // Certificate validation
    if (updateData.certificate && updateData.certificate.enabled) {
      if (typeof updateData.certificate.minScore !== 'number' || 
          updateData.certificate.minScore < 0 || 
          updateData.certificate.minScore > 100) {
        return res.status(400).json({ 
          message: 'Certificate minimum score must be a number between 0 and 100' 
        });
      }
    }

    // Process tags if provided
    if (updateData.tags && typeof updateData.tags === 'string') {
      updateData.tags = updateData.tags.split(',').map(t => t.trim()).filter(Boolean);
    }

    // Validate and convert cubeCost if provided
    if (updateData.cubeCost !== undefined) {
      console.log('Update - Received cubeCost:', updateData.cubeCost, 'Type:', typeof updateData.cubeCost);
      const parsedCubeCost = Number(updateData.cubeCost);
      console.log('Update - Parsed cubeCost:', parsedCubeCost, 'IsNaN:', isNaN(parsedCubeCost));
      if (isNaN(parsedCubeCost) || parsedCubeCost < 0) {
        return res.status(400).json({ message: 'cubeCost must be a non-negative number' });
      }
      updateData.cubeCost = parsedCubeCost;
    }

    // Validate and convert XP if provided
    if (updateData.xp !== undefined) {
      const parsedXp = Number(updateData.xp);
      if (isNaN(parsedXp) || parsedXp < 0) {
        return res.status(400).json({ message: 'XP must be a positive number' });
      }
      updateData.xp = parsedXp;
    }

    console.log('Course update - Final updateData:', updateData);
    console.log('Course update - Certificate data:', updateData.certificate);
    
    const updatedCourse = await Course.findByIdAndUpdate(
      courseId, 
      updateData, 
      { new: true, runValidators: true }
    );

    if (!updatedCourse) {
      return res.status(404).json({ message: 'Course not found' });
    }

    res.json({
      message: 'Course updated successfully',
      course: updatedCourse
    });
  } catch (err) {
    console.error('Error updating course:', err);
    res.status(500).json({ message: 'Server error while updating course' });
  }
});

// Delete a course (admin only)
router.delete('/delete-course/:id', async (req, res) => {
  try {
    const courseId = req.params.id;
    const deletedCourse = await Course.findByIdAndDelete(courseId);

    if (!deletedCourse) {
      return res.status(404).json({ message: 'Course not found' });
    }

    res.json({
      message: 'Course deleted successfully',
      courseId
    });
  } catch (err) {
    console.error('Error deleting course:', err);
    res.status(500).json({ message: 'Server error while deleting course' });
  }
});

// Get all courses for admin (with additional details)
router.get('/courses', async (req, res) => {
  try {
    const courses = await Course.find().sort({ createdAt: -1 });
    res.json(courses);
  } catch (err) {
    console.error('Error fetching courses:', err);
    res.status(500).json({ message: 'Server error while fetching courses' });
  }
});

// Get course statistics for admin dashboard
router.get('/course-stats', async (req, res) => {
  try {
    const totalCourses = await Course.countDocuments();
    const freeCourses = await Course.countDocuments({ price: 'Free' });
    const premiumCourses = await Course.countDocuments({ price: 'Premium' });
    const newCourses = await Course.countDocuments({ isNew: true });
    const trendingCourses = await Course.countDocuments({ isTrending: true });
    const certificateCourses = await Course.countDocuments({ 'certificate.enabled': true });

    res.json({
      totalCourses,
      freeCourses,
      premiumCourses,
      newCourses,
      trendingCourses,
      certificateCourses
    });
  } catch (err) {
    console.error('Error fetching course stats:', err);
    res.status(500).json({ message: 'Server error while fetching course stats' });
  }
});

// Update cube cost for a course (admin only)
router.patch('/courses/:id/cube-cost', async (req, res) => {
  try {
    const courseId = req.params.id;
    const { cubeCost } = req.body;
    if (cubeCost === undefined || cubeCost < 0) {
      return res.status(400).json({ message: 'cubeCost must be a non-negative number' });
    }
    const updatedCourse = await Course.findByIdAndUpdate(
      courseId,
      { cubeCost },
      { new: true, runValidators: true }
    );
    if (!updatedCourse) {
      return res.status(404).json({ message: 'Course not found' });
    }
    res.json({ message: 'Cube cost updated', course: updatedCourse });
  } catch (err) {
    console.error('Error updating cube cost:', err);
    res.status(500).json({ message: 'Server error while updating cube cost' });
  }
});

// Add module to course (for AddModule page)
router.post('/courses/:courseId/add-module', async (req, res) => {
  try {
    const { courseId } = req.params;
    const moduleData = req.body;

    // Check if course exists
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }

    // Create new module
    const newModule = new Module({
      ...moduleData,
      courseId
    });

    const savedModule = await newModule.save();

    res.status(201).json({
      message: 'Module added successfully',
      module: savedModule
    });
  } catch (err) {
    console.error('Error adding module to course:', err);
    res.status(500).json({ message: 'Server error while adding module' });
  }
});

// Module Management Routes

// Add a new module to a course
router.post('/courses/:courseId/modules', async (req, res) => {
  try {
    const { courseId } = req.params;
    const {
      title,
      type,
      order,
      description,
      content,
      expectedAnswer,
      dragItems,
      correctOrder,
      mcq,
      questions
    } = req.body;

    // Validate required fields
    if (!title || !type || order === undefined) {
      return res.status(400).json({ message: 'Missing required fields: title, type, order' });
    }

    // Type-specific validation
    if (type === 'lesson' && !content) {
      return res.status(400).json({ message: 'Lesson content is required' });
    }
    if (type === 'command' && (!content || !expectedAnswer)) {
      return res.status(400).json({ message: 'Command task and expected answer are required' });
    }
    if (type === 'drag-drop' && (!Array.isArray(dragItems) || !Array.isArray(correctOrder))) {
      return res.status(400).json({ message: 'Drag-drop items and correct order are required' });
    }
    if (type === 'mcq' && (!mcq || !mcq.question || !Array.isArray(mcq.options) || mcq.correct === undefined)) {
      return res.status(400).json({ message: 'MCQ question, options, and correct index are required' });
    }
    if (type === 'exam' && (!Array.isArray(questions) || questions.length === 0)) {
      return res.status(400).json({ message: 'Exam questions are required' });
    }

    // Check course exists
    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    // Create module
    const moduleData = {
      courseId,
      title,
      type,
      order,
      description,
      content,
      expectedAnswer,
      dragItems,
      correctOrder,
      mcq,
      questions
    };
    const newModule = new Module(moduleData);
    const savedModule = await newModule.save();

    res.status(201).json({ message: 'Module added successfully', module: savedModule });
  } catch (err) {
    console.error('Error adding module:', err);
    res.status(500).json({ message: 'Server error while adding module' });
  }
});

// User Management Routes

// Get all users
router.get('/users', async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    console.error('Error fetching users:', err);
    res.status(500).json({ message: 'Server error while fetching users' });
  }
});

// PATCH update cubes for a user (admin only)
router.patch('/users/:id/cubes', async (req, res) => {
  try {
    const userId = req.params.id;
    const { cubes } = req.body;
    if (typeof cubes !== 'number' || cubes < 0) {
      return res.status(400).json({ message: 'Cubes must be a non-negative number' });
    }
    const user = await User.findByIdAndUpdate(
      userId,
      { cubes },
      { new: true, runValidators: true }
    ).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ message: 'Cubes updated', user });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Referral Management Routes

// Get all referral tiers
router.get('/referral-tiers', async (req, res) => {
  try {
    const tiers = await ReferralTier.find().sort({ order: 1, referralsRequired: 1 });
    res.json(tiers);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Create a new referral tier
router.post('/referral-tiers', async (req, res) => {
  try {
    const { name, referralsRequired, cubesReward, order } = req.body;
    const tier = new ReferralTier({ name, referralsRequired, cubesReward, order });
    await tier.save();
    res.status(201).json(tier);
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: 'Server error' });
  }
});

// Update a referral tier
router.put('/referral-tiers/:id', async (req, res) => {
  try {
    const { name, referralsRequired, cubesReward, order } = req.body;
    const tier = await ReferralTier.findByIdAndUpdate(
      req.params.id,
      { name, referralsRequired, cubesReward, order },
      { new: true, runValidators: true }
    );
    if (!tier) return res.status(404).json({ message: 'Tier not found' });
    res.json(tier);
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: err.message });
    }
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete a referral tier
router.delete('/referral-tiers/:id', async (req, res) => {
  try {
    const tier = await ReferralTier.findByIdAndDelete(req.params.id);
    if (!tier) return res.status(404).json({ message: 'Tier not found' });
    res.json({ message: 'Tier deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Referral config endpoints
router.get('/referral-config', async (req, res) => {
  try {
    let config = await ReferralConfig.findOne();
    if (!config) config = await ReferralConfig.create({});
    res.json({ cubesForNewUser: config.cubesForNewUser, cubesForReferrer: config.cubesForReferrer });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/referral-config', async (req, res) => {
  try {
    const { cubesForNewUser, cubesForReferrer } = req.body;
    let config = await ReferralConfig.findOne();
    if (!config) config = await ReferralConfig.create({});
    config.cubesForNewUser = cubesForNewUser;
    config.cubesForReferrer = cubesForReferrer;
    await config.save();
    res.json({ cubesForNewUser: config.cubesForNewUser, cubesForReferrer: config.cubesForReferrer });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get cubes for referrer
router.get('/referral-cubes', async (req, res) => {
  try {
    let config = await ReferralConfig.findOne();
    if (!config) {
      config = new ReferralConfig({ cubesForNewUser: 10, cubesForReferrer: 10 });
      await config.save();
    }
    res.json({ cubesForReferrer: config.cubesForReferrer });
  } catch (err) {
    console.error('Error fetching referral cubes:', err);
    res.status(500).json({ message: 'Server error while fetching referral cubes' });
  }
});

// Update cubes for referrer
router.put('/referral-cubes', async (req, res) => {
  try {
    const { cubesForReferrer } = req.body;
    if (cubesForReferrer < 0) {
      return res.status(400).json({ message: 'Referral cubes must be non-negative' });
    }
    const config = await ReferralConfig.findOneAndUpdate(
      {},
      { cubesForReferrer },
      { new: true, upsert: true }
    );
    res.json({ message: 'Referral cubes updated successfully', cubesForReferrer: config.cubesForReferrer });
  } catch (err) {
    console.error('Error updating referral cubes:', err);
    res.status(500).json({ message: 'Server error while updating referral cubes' });
  }
});

// Admin: Create a new gift
router.post('/gifts', async (req, res) => {
  try {
    const { name, description, cubes, xp, active, recipients, message } = req.body;
    if (!name || !description) {
      return res.status(400).json({ message: 'Name and description are required' });
    }
    if ((cubes === undefined || cubes === 0) && (xp === undefined || xp === 0)) {
      return res.status(400).json({ message: 'At least one of cubes or xp must be provided' });
    }
    const gift = new Gift({ name, description, cubes: cubes || 0, xp: xp || 0, active: active !== false, recipients, message });
    await gift.save();
    res.status(201).json(gift);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Admin: Update a gift
router.put('/gifts/:id', async (req, res) => {
  try {
    const gift = await Gift.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!gift) return res.status(404).json({ message: 'Gift not found' });
    res.json(gift);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Admin: Delete a gift
router.delete('/gifts/:id', async (req, res) => {
  try {
    const gift = await Gift.findByIdAndDelete(req.params.id);
    if (!gift) return res.status(404).json({ message: 'Gift not found' });
    res.json({ message: 'Gift deleted' });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Admin: List all gifts (with analytics if requested)
router.get('/gifts', async (req, res) => {
  try {
    const isAdmin = req.user && req.user.role === 'admin';
    const gifts = await Gift.find();
    let users = [];
    if (isAdmin && req.query.analytics) {
      users = await User.find({}, '_id name email');
    }
    const result = gifts.map(gift => {
      let analytics = {};
      if (isAdmin && req.query.analytics) {
        const eligibleUsers = (gift.recipients && gift.recipients.length > 0)
          ? users.filter(u => gift.recipients.some(id => id.toString() === u._id.toString()))
          : users;
        const claimedUsers = eligibleUsers.filter(u => gift.claimedBy.some(id => id.toString() === u._id.toString()));
        const pendingUsers = eligibleUsers.filter(u => !gift.claimedBy.some(id => id.toString() === u._id.toString()));
        analytics = {
          claimedCount: claimedUsers.length,
          pendingCount: pendingUsers.length,
          claimedUsers,
          pendingUsers
        };
      }
      return { ...gift.toObject(), ...analytics };
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// XP Leaderboard and Management
router.get('/xp-leaderboard', async (req, res) => {
  try {
    const users = await User.find()
      .select('name username xp level')
      .sort({ xp: -1 });
    res.json(users);
  } catch (err) {
    console.error('Error fetching XP leaderboard:', err);
    res.status(500).json({ message: 'Server error while fetching XP leaderboard' });
  }
});

router.put('/user/:id/xp', async (req, res) => {
  try {
    const { xp, level } = req.body;
    const update = {};
    if (xp !== undefined) update.xp = xp;
    if (level !== undefined) update.level = level;
    const user = await User.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({ message: 'User XP/level updated', user });
  } catch (err) {
    console.error('Error updating user XP/level:', err);
    res.status(500).json({ message: 'Server error while updating user XP/level' });
  }
});

// Admin: Get all user payments (cube purchases) and analytics
router.get('/cube-payments', async (req, res) => {
  try {
    const { from, to } = req.query;
    let match = { type: 'purchase' };
    if (from || to) {
      match.createdAt = {};
      if (from) match.createdAt.$gte = new Date(from);
      if (to) match.createdAt.$lte = new Date(to);
    }
    const payments = await CubeTransaction.aggregate([
      { $match: match },
      {
        $lookup: {
          from: 'users',
          localField: 'userId',
          foreignField: '_id',
          as: 'user',
        },
      },
      { $unwind: '$user' },
      { $sort: { createdAt: -1 } },
    ]);
    // Analytics
    const totalMoney = await CubeTransaction.aggregate([
      { $match: { type: 'purchase' } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }
    ]);
    const today = new Date();
    today.setHours(0,0,0,0);
    const todayMoney = await CubeTransaction.aggregate([
      { $match: { type: 'purchase', createdAt: { $gte: today } } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }
    ]);
    console.log('[ADMIN-CUBE-PAYMENTS] Payments found:', payments.length, 'TotalMoney:', totalMoney[0]?.total || 0, 'TodayMoney:', todayMoney[0]?.total || 0);
    res.json({
      payments,
      totalMoney: totalMoney[0]?.total || 0,
      totalCount: totalMoney[0]?.count || 0,
      todayMoney: todayMoney[0]?.total || 0,
      todayCount: todayMoney[0]?.count || 0,
    });
  } catch (err) {
    console.error('Error fetching cube payments:', err);
    res.status(500).json({ message: 'Server error while fetching cube payments' });
  }
});

// Upload certificate template for a course
router.post('/courses/:id/certificate-template', upload.single('certificate'), async (req, res) => {
  try {
    const courseId = req.params.id;
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }
    const filePath = `/uploads/certificates/${req.file.filename}`;
    const course = await Course.findByIdAndUpdate(
      courseId,
      { 'certificate.templatePath': filePath },
      { new: true }
    );
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    res.json({ message: 'Certificate template uploaded successfully', templatePath: filePath, course });
  } catch (err) {
    console.error('Error uploading certificate template:', err);
    res.status(500).json({ message: 'Server error while uploading certificate template' });
  }
});

// Upload certificate template (admin only)
router.post('/upload-certificate-template', upload.single('template'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No template file provided' });
    }

    // Validate file type
    if (req.file.mimetype !== 'application/pdf') {
      return res.status(400).json({ message: 'Only PDF files are allowed' });
    }

    // Validate file size (max 10MB)
    if (req.file.size > 10 * 1024 * 1024) {
      return res.status(400).json({ message: 'File size must be less than 10MB' });
    }

    const courseId = req.body.courseId;
    
    // File is already saved by multer disk storage
    // Generate public URL for the saved file
    const templatePath = `/uploads/certificates/${req.file.filename}`;
    
    console.log('Template upload - File saved:', req.file.filename);
    console.log('Template upload - Generated path:', templatePath);
    
    res.status(200).json({
      message: 'Certificate template uploaded successfully',
      templatePath,
      fileName: req.file.filename
    });
  } catch (error) {
    console.error('Error uploading certificate template:', error);
    res.status(500).json({ message: 'Server error while uploading template' });
  }
});

// AI Tutor Settings Management

// Get AI tutor settings
router.get('/ai-tutor-settings', async (req, res) => {
  try {
    let settings = await AITutorSettings.findOne();
    if (!settings) {
      settings = new AITutorSettings();
      await settings.save();
    }
    res.json(settings);
  } catch (err) {
    console.error('Error fetching AI tutor settings:', err);
    res.status(500).json({ message: 'Server error while fetching AI tutor settings' });
  }
});

// Update AI tutor settings
router.put('/ai-tutor-settings', async (req, res) => {
  try {
    const { freeQueriesPerDay, queriesPerCube, isEnabled } = req.body;

    // Validation
    if (freeQueriesPerDay !== undefined && freeQueriesPerDay < 0) {
      return res.status(400).json({ message: 'Free queries per day must be non-negative' });
    }
    if (queriesPerCube !== undefined && queriesPerCube < 1) {
      return res.status(400).json({ message: 'Queries per cube must be at least 1' });
    }

    let settings = await AITutorSettings.findOne();
    if (!settings) {
      settings = new AITutorSettings();
    }

    if (freeQueriesPerDay !== undefined) settings.freeQueriesPerDay = freeQueriesPerDay;
    if (queriesPerCube !== undefined) settings.queriesPerCube = queriesPerCube;
    if (isEnabled !== undefined) settings.isEnabled = isEnabled;

    await settings.save();

    res.json({ message: 'AI tutor settings updated successfully', settings });
  } catch (err) {
    console.error('Error updating AI tutor settings:', err);
    res.status(500).json({ message: 'Server error while updating AI tutor settings' });
  }
});

// Get AI tutor usage statistics
router.get('/ai-tutor-stats', async (req, res) => {
  try {
    const { from, to } = req.query;

    // Build date filter
    let dateFilter = {};
    if (from || to) {
      if (from) dateFilter.$gte = from;
      if (to) dateFilter.$lte = to;
    }

    const matchStage = dateFilter.length ? { date: dateFilter } : {};

    // Get usage statistics
    const totalUsage = await AITutorUsage.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          totalFreeQueries: { $sum: '$freeQueriesUsed' },
          totalPaidQueries: { $sum: '$paidQueriesUsed' },
          totalCubesSpent: { $sum: '$totalCubesSpent' },
          uniqueUsers: { $addToSet: '$userId' }
        }
      }
    ]);

    // Get daily breakdown
    const dailyUsage = await AITutorUsage.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$date',
          freeQueries: { $sum: '$freeQueriesUsed' },
          paidQueries: { $sum: '$paidQueriesUsed' },
          cubesSpent: { $sum: '$totalCubesSpent' },
          users: { $addToSet: '$userId' }
        }
      },
      { $sort: { _id: -1 } }
    ]);

    // Get top users
    const topUsers = await AITutorUsage.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$userId',
          totalQueries: { $sum: { $add: ['$freeQueriesUsed', '$paidQueriesUsed'] } },
          cubesSpent: { $sum: '$totalCubesSpent' }
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user'
        }
      },
      { $unwind: '$user' },
      { $sort: { totalQueries: -1 } },
      { $limit: 10 }
    ]);

    const stats = totalUsage[0] || {
      totalFreeQueries: 0,
      totalPaidQueries: 0,
      totalCubesSpent: 0,
      uniqueUsers: []
    };

    res.json({
      totalFreeQueries: stats.totalFreeQueries,
      totalPaidQueries: stats.totalPaidQueries,
      totalQueries: stats.totalFreeQueries + stats.totalPaidQueries,
      totalCubesSpent: stats.totalCubesSpent,
      uniqueUsers: stats.uniqueUsers.length,
      dailyUsage,
      topUsers
    });
  } catch (err) {
    console.error('Error fetching AI tutor stats:', err);
    res.status(500).json({ message: 'Server error while fetching AI tutor stats' });
  }
});

// Homepage Statistics Management

// Get homepage statistics
router.get('/homepage-stats', async (req, res) => {
  try {
    let stats = await HomepageStats.findOne();
    if (!stats) {
      stats = new HomepageStats();
      await stats.save();
    }
    res.json(stats);
  } catch (err) {
    console.error('Error fetching homepage stats:', err);
    res.status(500).json({ message: 'Server error while fetching homepage stats' });
  }
});

// Update homepage statistics
router.put('/homepage-stats', async (req, res) => {
  try {
    const {
      activeHackers,
      labEnvironments,
      ctfChallenges,
      heroSuccessRate,
      activeStudents,
      handsOnLabs,
      certificatesEarned,
      statsSuccessRate,
      isEnabled
    } = req.body;

    // Validation
    const numericFields = {
      activeHackers,
      labEnvironments,
      ctfChallenges,
      heroSuccessRate,
      activeStudents,
      handsOnLabs,
      certificatesEarned,
      statsSuccessRate
    };

    for (const [field, value] of Object.entries(numericFields)) {
      if (value !== undefined && (typeof value !== 'number' || value < 0)) {
        return res.status(400).json({ message: `${field} must be a non-negative number` });
      }
    }

    let stats = await HomepageStats.findOne();
    if (!stats) {
      stats = new HomepageStats();
    }

    // Update fields if provided
    if (activeHackers !== undefined) stats.activeHackers = activeHackers;
    if (labEnvironments !== undefined) stats.labEnvironments = labEnvironments;
    if (ctfChallenges !== undefined) stats.ctfChallenges = ctfChallenges;
    if (heroSuccessRate !== undefined) stats.heroSuccessRate = heroSuccessRate;
    if (activeStudents !== undefined) stats.activeStudents = activeStudents;
    if (handsOnLabs !== undefined) stats.handsOnLabs = handsOnLabs;
    if (certificatesEarned !== undefined) stats.certificatesEarned = certificatesEarned;
    if (statsSuccessRate !== undefined) stats.statsSuccessRate = statsSuccessRate;
    if (isEnabled !== undefined) stats.isEnabled = isEnabled;

    await stats.save();

    res.json({ message: 'Homepage statistics updated successfully', stats });
  } catch (err) {
    console.error('Error updating homepage stats:', err);
    res.status(500).json({ message: 'Server error while updating homepage stats' });
  }
});

// Fix fractional cubes endpoint
router.post('/fix-fractional-cubes', async (req, res) => {
  try {
    // Find all users with fractional cubes
    const users = await User.find({});

    let fixedCount = 0;
    const bulkOps = [];
    const fixedUsers = [];

    for (const user of users) {
      if (user.cubes % 1 !== 0) { // Has fractional part
        const originalCubes = user.cubes;
        const roundedCubes = Math.ceil(user.cubes); // Round UP to benefit users

        bulkOps.push({
          updateOne: {
            filter: { _id: user._id },
            update: { cubes: roundedCubes }
          }
        });

        fixedUsers.push({
          username: user.username || user.email,
          originalCubes,
          roundedCubes
        });

        fixedCount++;
      }
    }

    if (bulkOps.length > 0) {
      await User.bulkWrite(bulkOps);

      res.json({
        message: `Successfully fixed ${fixedCount} user accounts with fractional cubes`,
        fixedCount,
        fixedUsers
      });
    } else {
      res.json({
        message: 'No users with fractional cubes found. All cube balances are already whole numbers.',
        fixedCount: 0,
        fixedUsers: []
      });
    }

  } catch (err) {
    console.error('Error fixing fractional cubes:', err);
    res.status(500).json({ message: 'Server error while fixing fractional cubes' });
  }
});

// List existing certificate templates (admin only)
router.get('/certificate-templates', async (req, res) => {
  try {
    const dir = path.join(__dirname, '../../uploads/certificates');
    if (!fs.existsSync(dir)) {
      return res.json([]);
    }
    const files = fs.readdirSync(dir).filter(name => name.toLowerCase().endsWith('.pdf'));
    const items = files.map((name) => {
      const fullPath = path.join(dir, name);
      const stats = fs.statSync(fullPath);
      return {
        fileName: name,
        templatePath: `/uploads/certificates/${name}`,
        size: stats.size,
        uploadedAt: stats.mtime
      };
    }).sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
    res.json(items);
  } catch (error) {
    console.error('Error listing certificate templates:', error);
    res.status(500).json({ message: 'Server error while listing templates' });
  }
});

module.exports = router;