const express = require('express');
const mongoose = require('mongoose');
const User = require('../models/User');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const CubeTransaction = require('../models/CubeTransaction');
const ReferralTier = require('../models/ReferralTier');
const ReferralConfig = require('../models/ReferralConfig');
const auth = require('../middleware/auth');
const router = express.Router();
const firebaseAuth = require('../middleware/firebaseAuth');

// Specific routes FIRST
router.get('/referral-tiers', async (req, res) => {
  try {
    const tiers = await ReferralTier.find().sort({ minReferrals: 1 });
    res.json(tiers || []);
  } catch (err) {
    console.error('Error fetching referral tiers:', err);
    res.status(500).json({ message: 'Server error while fetching referral tiers' });
  }
});

router.get('/referral-leaderboard', async (req, res) => {
  try {
    const users = await User.find({ isActive: true })
      .select('name username referralCount cubes profileImage')
      .sort({ referralCount: -1 })
      .limit(10)
      .lean();
    
    
    res.json(users || []);
  } catch (err) {
    console.error('Error fetching referral leaderboard:', err);
    res.status(500).json({ message: 'Server error while fetching referral leaderboard' });
  }
});

// Get referral configuration (public endpoint for students)
router.get('/referral-config', async (req, res) => {
  try {
    const config = await ReferralConfig.findOne();
    res.json(config || { 
      isEnabled: true, 
      cubesForNewUser: 10, 
      cubesForReferrer: 20,
      signupReward: 20, 
      referralCodeLength: 8, 
      maxReferralsPerUser: 50 
    });
  } catch (err) {
    console.error('Error fetching referral config:', err);
    res.status(500).json({ message: 'Server error while fetching referral config' });
  }
});

router.get('/recent-referrals', auth, async (req, res) => {
  try {
    if (!req.user || !req.user._id) {
      return res.status(401).json({ message: 'User not authenticated' });
    }
    
    const referredUsers = await User.find({ referrer: req.user._id })
      .select('name username createdAt')
      .sort({ createdAt: -1 })
      .limit(5);
    
    res.json(referredUsers || []);
  } catch (err) {
    console.error('Error fetching recent referrals:', err);
    res.status(500).json({ message: 'Server error while fetching recent referrals' });
  }
});

router.post('/referrals/send-invites', auth, async (req, res) => {
  try {
    const { emails } = req.body;
    
    if (!emails || !Array.isArray(emails) || emails.length === 0) {
      return res.status(400).json({ message: 'Emails array is required' });
    }
    
    // Here you would typically send emails
    // For now, we'll just return success
    res.json({ 
      message: 'Invites sent successfully',
      sentCount: emails.length
    });
  } catch (err) {
    console.error('Error sending referral invites:', err);
    res.status(500).json({ message: 'Server error while sending invites' });
  }
});

router.get('/leaderboard', async (req, res) => {
  try {
    const { by = 'xp', limit = 10 } = req.query;
    const sortField = by === 'cubes' ? 'cubes' : 'xp';
    const users = await User.find({ isActive: true })
      .select(`name username ${sortField} profileImage`)
      .sort({ [sortField]: -1 })
      .limit(parseInt(limit));
    res.json(users.map((u, idx) => ({
      rank: idx + 1,
      _id: u._id,
      name: u.name,
      username: u.username,
      xp: u.xp || 0,
      cubes: u.cubes || 0,
      profileImage: u.profileImage || null
    })));
  } catch (err) {
    console.error('Error fetching leaderboard:', err);
    res.status(500).json({ message: 'Server error while fetching leaderboard' });
  }
});

// Get a user's global rank by XP
router.get('/:id/rank', async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('xp');
    if (!user) return res.status(404).json({ message: 'User not found' });
    const userXp = user.xp || 0;
    const higher = await User.countDocuments({ xp: { $gt: userXp } });
    const totalUsers = await User.countDocuments();
    res.json({ rank: higher + 1, totalUsers, xp: userXp });
  } catch (err) {
    console.error('Error fetching user rank:', err);
    res.status(500).json({ message: 'Server error while fetching user rank' });
  }
});

router.get('/search/users', auth, async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q) {
      return res.status(400).json({ message: 'Search query is required' });
    }
    
    const users = await User.find({
      $or: [
        { name: { $regex: q, $options: 'i' } },
        { username: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } }
      ]
    }).select('-password').limit(20);
    
    res.json(users);
  } catch (err) {
    console.error('Error searching users:', err);
    res.status(500).json({ message: 'Server error while searching users' });
  }
});

// Gift routes have been moved to /routes/gifts.js

// Then ID-based routes
// Get all users (admin only)
router.get('/', auth, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin only.' });
    }
    
     // Add pagination to prevent memory overload
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const users = await User.find()
      .select('-password')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);
    res.json(users);
  } catch (err) {
    console.error('Error fetching users:', err);
    res.status(500).json({ message: 'Server error while fetching users' });
  }
});

// Create new user (admin only)
router.post('/', auth, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin only.' });
    }
    
    const { name, username, email, password, role, profileImage } = req.body;

    // Validate required fields
    if (!name || !username || !email) {
      return res.status(400).json({ message: 'Name, username, and email are required' });
    }

    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [{ email }, { username }]
    });

    if (existingUser) {
      return res.status(400).json({ 
        message: existingUser.email === email ? 'Email already registered' : 'Username already taken' 
      });
    }

    // Use provided password or generate a default password
    const finalPassword = password || Math.random().toString(36).substring(2, 15);
    const hashedPassword = await bcrypt.hash(finalPassword, 10);

    // Generate referral code
    const { generateUniqueReferralCode } = require('../utils/referralCode');
    const referralCode = await generateUniqueReferralCode(
      username,
      async (code) => {
        const existingUser = await User.findOne({ referralCode: code });
        return !!existingUser;
      }
    );

    // Get default cubes from config
    const config = await ReferralConfig.findOne();
    const defaultCubes = config?.cubesForNewUser || 10;

    // Create new user
    const user = new User({
      name,
      username,
      email,
      password: hashedPassword,
      role: role || 'student',
      profileImage: profileImage || '',
      isActive: true,
      cubes: defaultCubes,
      referralCode
    });

    await user.save();

    // Record default cubes transaction
    const defaultTransaction = new CubeTransaction({
      userId: user._id,
      type: 'earn',
      amount: defaultCubes,
      balanceBefore: 0,
      balanceAfter: defaultCubes,
      description: 'Default signup cubes (admin created)',
      relatedItem: {
        type: 'signup',
        itemId: user._id,
        itemName: 'Account Creation'
      }
    });
    await defaultTransaction.save();

    // Return user data (without password)
    const userResponse = {
      _id: user._id,
      name: user.name,
      username: user.username,
      email: user.email,
      role: user.role,
      profileImage: user.profileImage,
      cubes: user.cubes,
      referralCode: user.referralCode,
      isActive: user.isActive,
      createdAt: user.createdAt
    };

    res.status(201).json({
      message: 'User created successfully',
      user: userResponse,
      defaultPassword: finalPassword // Include this so admin can share it with the user
    });

  } catch (err) {
    console.error('Error creating user:', err);
    if (err.code === 11000) {
      const field = Object.keys(err.keyPattern)[0];
      return res.status(400).json({ 
        message: `${field.charAt(0).toUpperCase() + field.slice(1)} already exists` 
      });
    }
    res.status(500).json({ message: 'Server error while creating user' });
  }
});

// Check username availability
router.get('/check-username', async (req, res) => {
  try {
    const { username } = req.query;
    if (!username) return res.status(400).json({ available: false, message: 'No username provided' });
    const exists = await User.findOne({ username: username.toLowerCase() });
    res.json({ available: !exists });
  } catch (err) {
    res.status(500).json({ available: false, message: 'Server error' });
  }
});

// Get current user's profile
router.get('/me', auth, async (req, res) => {
  try {
    if (!req.user || !req.user._id) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    // Generate referral code if user doesn't have one
    if (!req.user.referralCode) {
      const { generateUniqueReferralCode } = require('../utils/referralCode');
      const referralCode = await generateUniqueReferralCode(
        req.user.username,
        async (code) => {
          const existingUser = await User.findOne({ referralCode: code });
          return !!existingUser;
        }
      );

      // Update user with new referral code
      await User.findByIdAndUpdate(req.user._id, { referralCode });
      req.user.referralCode = referralCode;
    }

    // Get referral stats
    const referralStats = {
      totalReferrals: req.user.referralCount || 0,
      successfulReferrals: req.user.referralCount || 0,
      cubesEarned: 0, // This could be calculated from transactions
      currentRank: 0
    };

    const userResponse = {
      ...req.user.toObject(),
      referralStats
    };

    res.json(userResponse);
  } catch (err) {
    console.error('Error fetching user profile:', err);
    res.status(500).json({ message: 'Server error while fetching profile' });
  }
});

// Update current user's profile (name, username)
router.put('/me', auth, async (req, res) => {
  try {
    const { name, username } = req.body;
    const updateData = {};
    if (name) updateData.name = name;
    if (username) updateData.username = username.toLowerCase();
    // Check for username uniqueness
    if (username) {
      const exists = await User.findOne({ username: username.toLowerCase(), _id: { $ne: req.user._id } });
      if (exists) return res.status(400).json({ message: 'Username already taken' });
    }
    const user = await User.findByIdAndUpdate(
      req.user._id,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ message: 'Profile updated', user });
  } catch (err) {
    res.status(500).json({ message: 'Server error while updating profile' });
  }
});

// Example protected route
router.get('/profile', firebaseAuth, async (req, res) => {
  const { uid, email } = req.firebaseUser;
  let user = await User.findOne({ firebaseUid: uid });
  if (!user) {
    user = await User.create({
      firebaseUid: uid,
      email,
      // ...other default fields
    });
  }
  res.json(user);
});

// Get user by ID
router.get('/:id', auth, async (req, res) => {
  if (req.params.id === 'me') {
    return res.status(400).json({ message: 'Use /api/users/me for current user profile.' });
  }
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

// Update user profile
router.put('/:id', auth, async (req, res) => {
  try {
    // Check if user is admin or updating their own profile
    if (req.user.role !== 'admin' && req.user._id.toString() !== req.params.id) {
      return res.status(403).json({ message: 'Access denied.' });
    }
    
    const { name, username, email, profileImage, cubes, role } = req.body;
    const updateData = {};
    if (name) updateData.name = name;
    if (username) updateData.username = username;
    if (email) updateData.email = email;
    if (profileImage !== undefined) updateData.profileImage = profileImage;
    if (cubes !== undefined) updateData.cubes = cubes;
    if (role && ['student', 'admin'].includes(role)) updateData.role = role;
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

// Change password
router.put('/:id/password', auth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current password and new password are required' });
    }
    
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Verify current password
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }
    
    // Hash new password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(newPassword, saltRounds);
    
    user.password = hashedPassword;
    await user.save();
    
    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    console.error('Error changing password:', err);
    res.status(500).json({ message: 'Server error while changing password' });
  }
});

// Reset password (admin only)
router.post('/:id/reset-password', auth, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin only.' });
    }
    
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Generate new password
    const newPassword = Math.random().toString(36).substring(2, 15);
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    
    user.password = hashedPassword;
    await user.save();
    
    res.json({ 
      message: 'Password reset successfully',
      newPassword
    });
  } catch (err) {
    console.error('Error resetting password:', err);
    res.status(500).json({ message: 'Server error while resetting password' });
  }
});

// Get user's cube transactions
router.get('/:id/transactions', auth, async (req, res) => {
  try {
    const transactions = await CubeTransaction.find({ userId: req.params.id })
      .sort({ createdAt: -1 })
      .limit(50);
    
    res.json(transactions);
  } catch (err) {
    console.error('Error fetching transactions:', err);
    res.status(500).json({ message: 'Server error while fetching transactions' });
  }
});

// Get user statistics
router.get('/:id/stats', auth, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Get cube transaction stats
    const totalEarned = await CubeTransaction.aggregate([
      { $match: { userId: user._id, type: 'earn' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    
    const totalSpent = await CubeTransaction.aggregate([
      { $match: { userId: user._id, type: 'spend' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    
    const totalPurchased = await CubeTransaction.aggregate([
      { $match: { userId: user._id, type: 'purchase' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    
    res.json({
      currentCubes: user.cubes,
      totalEarned: totalEarned[0]?.total || 0,
      totalSpent: totalSpent[0]?.total || 0,
      totalPurchased: totalPurchased[0]?.total || 0,
      joinDate: user.createdAt
    });
  } catch (err) {
    console.error('Error fetching user stats:', err);
    res.status(500).json({ message: 'Server error while fetching user stats' });
  }
});

// Delete user account
router.delete('/:id', auth, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied. Admin only.' });
    }
    
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Also delete related data (progress, transactions, etc.)
    await CubeTransaction.deleteMany({ userId: req.params.id });
    // Add other cleanup as needed
    
    res.json({ message: 'User account deleted successfully' });
  } catch (err) {
    console.error('Error deleting user:', err);
    res.status(500).json({ message: 'Server error while deleting user' });
  }
});

module.exports = router; 
