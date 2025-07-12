const express = require('express');
const PremiumPackage = require('../models/PremiumPackage');
const router = express.Router();

// Get all active premium packages (public endpoint)
router.get('/packages', async (req, res) => {
  try {
    const packages = await PremiumPackage.find({ isActive: true })
      .sort({ sortOrder: 1, createdAt: -1 })
      .select('-__v');
    
    res.json(packages);
  } catch (err) {
    console.error('Error fetching premium packages:', err);
    res.status(500).json({ message: 'Server error while fetching premium packages' });
  }
});

// Get a specific premium package by ID (public endpoint)
router.get('/packages/:id', async (req, res) => {
  try {
    const packageId = req.params.id;
    const premiumPackage = await PremiumPackage.findOne({ 
      id: packageId, 
      isActive: true 
    }).select('-__v');

    if (!premiumPackage) {
      return res.status(404).json({ message: 'Premium package not found' });
    }

    res.json(premiumPackage);
  } catch (err) {
    console.error('Error fetching premium package:', err);
    res.status(500).json({ message: 'Server error while fetching premium package' });
  }
});

module.exports = router; 