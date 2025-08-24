const express = require('express');
const mongoose = require('mongoose');
const User = require('../models/User');
const Gift = require('../models/Gift');
const CubeTransaction = require('../models/CubeTransaction');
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
    console.log('Gift claim request received');
    console.log('Request headers:', req.headers);
    console.log('Request user:', req.user);
    console.log('Request params:', req.params);

    if (!req.user) {
      console.error('No user found in request');
      return res.status(401).json({ message: 'User not authenticated' });
    }

    const userId = req.user._id;
    const giftId = req.params.id;

    console.log(`Gift claim attempt - User: ${userId}, Gift: ${giftId}`);
    
    if (!userId) {
      console.error('User ID is missing');
      return res.status(400).json({ message: 'User ID is required' });
    }

    if (!giftId) {
      console.error('Gift ID is missing');
      return res.status(400).json({ message: 'Gift ID is required' });
    }

    // Validate MongoDB ObjectId format
    if (!mongoose.Types.ObjectId.isValid(giftId)) {
      console.error(`Invalid gift ID format: ${giftId}`);
      return res.status(400).json({ message: 'Invalid gift ID format' });
    }

    console.log(`Validation passed - User ID: ${userId}, Gift ID: ${giftId}`);

    // First check if the gift exists and user hasn't claimed it
    console.log('Looking for gift with ID:', giftId);
    const existingGift = await Gift.findById(giftId);
    console.log('Found gift:', existingGift ? 'Yes' : 'No');

    if (!existingGift) {
      console.error(`Gift not found with ID: ${giftId}`);
      return res.status(404).json({ message: 'Gift not found' });
    }

    console.log('Gift details:', {
      id: existingGift._id,
      name: existingGift.name,
      active: existingGift.active,
      claimedBy: existingGift.claimedBy,
      recipients: existingGift.recipients
    });

    if (!existingGift.active) {
      console.error(`Gift is inactive: ${giftId}`);
      return res.status(400).json({ message: 'Gift is inactive' });
    }

    const alreadyClaimed = existingGift.claimedBy.some(id => id.toString() === userId.toString());
    console.log('Already claimed by user?', alreadyClaimed);

    if (alreadyClaimed) {
      console.error(`Gift already claimed by user: ${userId}`);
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
    console.log('Checking eligibility...');
    console.log('Gift recipients:', gift.recipients);
    console.log('User ID:', userId);

    const hasRecipients = gift.recipients && gift.recipients.length > 0;
    const isEligible = !hasRecipients || gift.recipients.some(id => id.toString() === userId.toString());

    console.log('Has specific recipients?', hasRecipients);
    console.log('User is eligible?', isEligible);

    if (!isEligible) {
      console.error(`User ${userId} is not eligible for gift ${giftId}`);
      return res.status(403).json({ message: 'You are not eligible to claim this gift' });
    }

    // Add cubes/xp to user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const updateData = {};
    const oldCubes = user.cubes || 0;
    const oldXp = user.xp || 0;

    if (gift.cubes) {
      updateData.cubes = oldCubes + gift.cubes;
    }
    if (gift.xp) {
      updateData.xp = oldXp + gift.xp;
    }

    if (Object.keys(updateData).length > 0) {
      try {
        // Update user with new balances
        const updatedUser = await User.findByIdAndUpdate(userId, updateData, { new: true });
        if (!updatedUser) {
          throw new Error('Failed to update user balance');
        }

        // Create cube transaction record if cubes were awarded
        if (gift.cubes && gift.cubes > 0) {
          const cubeTransaction = new CubeTransaction({
            userId: userId,
            type: 'earn',
            amount: gift.cubes,
            balanceBefore: oldCubes,
            balanceAfter: updateData.cubes,
            description: `Gift claimed: ${gift.name}`,
            relatedItem: {
              type: 'gift',
              itemId: gift._id,
              itemName: gift.name
            }
          });

          try {
            await cubeTransaction.save();
            console.log(`Cube transaction created for gift claim: ${gift.cubes} cubes`);
          } catch (transactionError) {
            console.error('Error creating cube transaction:', transactionError);
            // Don't fail the entire operation if transaction logging fails
          }
        }

        console.log(`Gift claimed by user ${userId}: +${gift.cubes || 0} cubes, +${gift.xp || 0} XP`);
      } catch (updateError) {
        console.error('Error updating user balance:', updateError);
        throw new Error('Failed to update user balance after gift claim');
      }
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
    console.error('Gift claiming error:', err);
    console.error('Error stack:', err.stack);
    res.status(500).json({
      message: 'Server error while claiming gift',
      error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
    });
  }
});

module.exports = router; 