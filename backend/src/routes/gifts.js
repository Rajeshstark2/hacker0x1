const express = require('express');
const mongoose = require('mongoose');
const User = require('../models/User');
const Gift = require('../models/Gift');
const auth = require('../middleware/auth');
const router = express.Router();

// Get gifts for a user
router.get('/', auth, async (req, res) => {
  try {
    const userId = req.user._id;
    const isAdmin = req.user && req.user.role === 'admin';
    const gifts = await Gift.find({ active: true });
    let users = [];
    if (isAdmin && req.query.analytics) {
      // For analytics, fetch all users
      users = await User.find({}, '_id name email');
    }
    const result = gifts
      .filter(gift => !gift.recipients || gift.recipients.length === 0 || gift.recipients.some(id => id.toString() === userId.toString()))
      .map(gift => {
        const claimed = gift.claimedBy.some(id => id.toString() === userId.toString());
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
        return { ...gift.toObject(), claimed, ...analytics };
      });
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: 'Server error while fetching gifts' });
  }
});

// Claim a gift
router.post('/:id/claim', auth, async (req, res) => {
  try {
    const userId = req.user._id;
    const giftId = req.params.id;
    
    if (!userId) {
      return res.status(400).json({ message: 'User ID is required' });
    }
    
    if (!giftId) {
      return res.status(400).json({ message: 'Gift ID is required' });
    }
    
    // Validate MongoDB ObjectId format
    if (!giftId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ message: 'Invalid gift ID format' });
    }

    // First check if the gift exists and user hasn't claimed it
    const existingGift = await Gift.findById(giftId);
    
    if (!existingGift) {
      return res.status(404).json({ message: 'Gift not found' });
    }
    if (!existingGift.active) {
      return res.status(404).json({ message: 'Gift is inactive' });
    }
    if (existingGift.claimedBy.some(id => id.toString() === userId.toString())) {
      return res.status(400).json({ message: 'Gift already claimed' });
    }

    // Use findOneAndUpdate with atomic operation to prevent race conditions
    const gift = await Gift.findOneAndUpdate(
      {
        _id: giftId,
        active: true
      },
      {
        $addToSet: { claimedBy: userId } // Use $addToSet to prevent duplicates
      },
      { new: true }
    );
    
    if (!gift) {
      return res.status(400).json({ message: 'Unable to claim gift' });
    }

    // Check eligibility
    if (gift.recipients && gift.recipients.length > 0 && !gift.recipients.some(id => id.toString() === userId)) {
      return res.status(403).json({ message: 'You are not eligible to claim this gift' });
    }

    // Add cubes/xp to user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const updateData = {};
    if (gift.cubes) {
      updateData.cubes = (user.cubes || 0) + gift.cubes;
    }
    if (gift.xp) {
      updateData.xp = (user.xp || 0) + gift.xp;
    }

    if (Object.keys(updateData).length > 0) {
      await User.findByIdAndUpdate(userId, updateData);
    }

    res.json({ 
      message: 'Gift claimed successfully', 
      cubes: updateData.cubes || user.cubes, 
      xp: updateData.xp || user.xp,
      gift: {
        _id: gift._id,
        name: gift.name,
        description: gift.description,
        cubes: gift.cubes,
        xp: gift.xp
      }
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error while claiming gift' });
  }
});

module.exports = router; 