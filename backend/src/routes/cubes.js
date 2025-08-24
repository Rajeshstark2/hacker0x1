const express = require('express');
const mongoose = require('mongoose');
const auth = require('../middleware/auth');
const CubeTransaction = require('../models/CubeTransaction');
const User = require('../models/User');
const router = express.Router();

// Cashfree integration for purchasing cubes
const { Cashfree } = require('cashfree-pg');
const CASHFREE_CLIENT_ID = process.env.CASHFREE_CLIENT_ID;
const CASHFREE_CLIENT_SECRET = process.env.CASHFREE_CLIENT_SECRET;
const CASHFREE_ENV = process.env.CASHFREE_ENV === 'PRODUCTION' ? Cashfree.PRODUCTION : Cashfree.SANDBOX;
const cashfree = new Cashfree(CASHFREE_ENV, CASHFREE_CLIENT_ID, CASHFREE_CLIENT_SECRET);

// Get current user's cube balance (authenticated)
router.get('/user-cubes', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('cubes').lean();
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    res.json({ cubes: user.cubes });
  } catch (err) {
    console.error('Error fetching user cube balance:', err);
    res.status(500).json({ message: 'Server error while fetching cube balance' });
  }
});

// Get user's cube balance
router.get('/balance/:userId', async (req, res) => {
  try {
    const user = await User.findById(req.params.userId).select('cubes').lean();
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    res.json({ cubes: user.cubes });
  } catch (err) {
    console.error('Error fetching cube balance:', err);
    res.status(500).json({ message: 'Server error while fetching cube balance' });
  }
});

// Get transaction summary (authenticated user)
router.get('/transactions/summary', auth, async (req, res) => {
  try {
    const userId = req.user._id;

    const summary = await CubeTransaction.aggregate([
      { $match: { userId: userId } },
      {
        $group: {
          _id: '$type',
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      }
    ]);

    // Map summary to an object for easy access
    const summaryMap = summary.reduce((acc, item) => {
      acc[item._id] = { total: item.total, count: item.count };
      return acc;
    }, {});

    // Calculate totals
    const totalPurchased = summaryMap.purchase?.total || 0;
    const totalSpent = summaryMap.spend?.total || 0;
    const totalEarned = summaryMap.earn?.total || 0;
    const totalBonuses = summaryMap.bonus?.total || 0;
    const totalAdminGrant = summaryMap.admin_grant?.total || 0;

    // Net balance calculation (matches frontend logic)
    const netBalance = totalPurchased + totalEarned + totalBonuses + totalAdminGrant - totalSpent;

    res.json({
      totalPurchased,
      totalSpent,
      totalEarned,
      netBalance,
      transactionCounts: Object.fromEntries(
        Object.entries(summaryMap).map(([type, val]) => [type, val.count])
      )
    });
  } catch (err) {
    console.error('Error fetching transaction summary:', err);
    res.status(500).json({ message: 'Server error while fetching transaction summary' });
  }
});

// Get user's cube transactions
router.get('/transactions/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { type, limit = 50, page = 1 } = req.query;
    
    let query = { userId };
    if (type) {
      query.type = type;
    }
    
    const transactions = await CubeTransaction.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));
    
    const total = await CubeTransaction.countDocuments(query);
    
    res.json({
      transactions,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (err) {
    console.error('Error fetching transactions:', err);
    res.status(500).json({ message: 'Server error while fetching transactions' });
  }
});

// Spend cubes
router.post('/spend', async (req, res) => {
  try {
    const { userId, amount, description, relatedItem } = req.body;
    
    if (!userId || !amount || !description) {
      return res.status(400).json({ message: 'Missing required fields' });
    }
    
    if (amount <= 0) {
      return res.status(400).json({ message: 'Amount must be positive' });
    }
    
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    if (user.cubes < amount) {
      return res.status(400).json({ message: 'Insufficient cubes' });
    }
    
    const balanceBefore = user.cubes;
    user.cubes -= amount;
    await user.save();
    
    // Record transaction
    const transaction = new CubeTransaction({
      userId,
      type: 'spend',
      amount,
      balanceBefore,
      balanceAfter: user.cubes,
      description,
      relatedItem
    });
    await transaction.save();
    
    res.json({ 
      message: 'Cubes spent successfully', 
      newBalance: user.cubes,
      transaction 
    });
  } catch (err) {
    console.error('Error spending cubes:', err);
    res.status(500).json({ message: 'Server error while spending cubes' });
  }
});

// Earn cubes
router.post('/earn', async (req, res) => {
  try {
    const { userId, amount, description, relatedItem } = req.body;
    
    if (!userId || !amount || !description) {
      return res.status(400).json({ message: 'Missing required fields' });
    }
    
    if (amount <= 0) {
      return res.status(400).json({ message: 'Amount must be positive' });
    }
    
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    const balanceBefore = user.cubes;
    user.cubes += amount;
    await user.save();
    
    // Record transaction
    const transaction = new CubeTransaction({
      userId,
      type: 'earn',
      amount,
      balanceBefore,
      balanceAfter: user.cubes,
      description,
      relatedItem
    });
    await transaction.save();
    
    res.json({ 
      message: 'Cubes earned successfully', 
      newBalance: user.cubes,
      transaction 
    });
  } catch (err) {
    console.error('Error earning cubes:', err);
    res.status(500).json({ message: 'Server error while earning cubes' });
  }
});

// Purchase cubes (admin only)
router.post('/purchase', async (req, res) => {
  try {
    const { userId, amount, description, paymentMethod, packageName } = req.body;
    
    if (!userId || !amount || !description) {
      return res.status(400).json({ message: 'Missing required fields' });
    }
    
    if (amount <= 0) {
      return res.status(400).json({ message: 'Amount must be positive' });
    }
    
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    const balanceBefore = user.cubes;
    user.cubes += amount;
    await user.save();
    
    // Record transaction
    const transaction = new CubeTransaction({
      userId,
      type: 'purchase',
      amount,
      balanceBefore,
      balanceAfter: user.cubes,
      description,
      metadata: {
        paymentMethod,
        packageName
      }
    });
    await transaction.save();
    
    res.json({ 
      message: 'Cubes purchased successfully', 
      newBalance: user.cubes,
      transaction 
    });
  } catch (err) {
    console.error('Error purchasing cubes:', err);
    res.status(500).json({ message: 'Server error while purchasing cubes' });
  }
});

// Get cube statistics
router.get('/stats/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    
    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: 'Invalid user ID' });
    }
    
    const totalEarned = await CubeTransaction.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(userId), type: 'earn' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    
    const totalSpent = await CubeTransaction.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(userId), type: 'spend' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    
    const totalPurchased = await CubeTransaction.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(userId), type: 'purchase' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    
    const user = await User.findById(userId).select('cubes');
    
    res.json({
      currentBalance: user?.cubes || 0,
      totalEarned: totalEarned[0]?.total || 0,
      totalSpent: totalSpent[0]?.total || 0,
      totalPurchased: totalPurchased[0]?.total || 0
    });
  } catch (err) {
    console.error('Error fetching cube stats:', err);
    res.status(500).json({ message: 'Server error while fetching cube stats' });
  }
});

// Get cube transactions (authenticated user)
router.get('/transactions', auth, async (req, res) => {
  try {
    const { page = 1, limit = 20, type } = req.query;
    const userId = req.user._id;
    
    const filter = { userId };
    if (type) filter.type = type;
    
    const transactions = await CubeTransaction.find(filter)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));
    
    const total = await CubeTransaction.countDocuments(filter);
    
    res.json({
      transactions,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (err) {
    console.error('Error fetching cube transactions:', err);
    res.status(500).json({ message: 'Server error while fetching cube transactions' });
  }
});

// Endpoint to create a Cashfree order for purchasing cubes
router.post('/create-order', auth, async (req, res) => {
  try {
    const { amount, packageName } = req.body;
    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'Invalid amount' });
    }
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    const request = {
      order_amount: amount,
      order_currency: 'INR',
      customer_details: {
        customer_id: user._id.toString(),
        customer_name: user.name || '',
        customer_email: user.email || '',
        customer_phone: user.phone && user.phone.trim() ? user.phone : '9999999999',
      },
      order_meta: {
        return_url: `${process.env.CASHFREE_RETURN_URL || 'https://hacker0x1.netlify.app/purchase-cubes/success'}?order_id={order_id}&amount=${amount}&packageName=${encodeURIComponent(packageName || '')}`,
      },
      order_note: `Cube purchase${packageName ? ' - ' + packageName : ''}`,
    };
    const response = await cashfree.PGCreateOrder(request);
    console.log('Cashfree PGCreateOrder response:', response.data);
    if (!response.data || !response.data.payment_session_id) {
      console.error('Cashfree order creation failed:', response.data);
      return res.status(500).json({ error: 'Failed to create payment session', details: response.data });
    }
    res.json(response.data);
  } catch (error) {
    console.error('Error creating Cashfree order:', error);
    res.status(500).json({ error: error.response?.data || error.message });
  }
});

// Endpoint to verify payment and credit cubes
router.get('/verify-order', auth, async (req, res) => {
  try {
    const { order_id, amount, packageName } = req.query;
    if (!order_id) {
      console.error('[VERIFY-ORDER] Missing order_id');
      return res.status(400).json({ message: 'Missing order_id' });
    }
    const response = await cashfree.PGFetchOrder(order_id);
    console.log('[VERIFY-ORDER] Cashfree order fetch:', { order_id, status: response.data.order_status, amount, packageName, user: req.user?._id });
    if (response.data.order_status === 'PAID') {
      // Credit cubes if not already credited for this order
      const existing = await CubeTransaction.findOne({
        userId: req.user._id,
        description: { $regex: order_id },
        type: 'purchase',
      });
      if (existing) {
        console.log('[VERIFY-ORDER] Already credited for this order:', order_id);
        return res.json({ success: true, message: 'Already credited', cubes: req.user.cubes });
      }
      // Determine cubes to credit
      let cubesToCredit = parseInt(amount) || 0;
      if (packageName) {
        // Try to get cubes from PremiumPackage
        const PremiumPackage = require('../models/PremiumPackage');
        const pkg = await PremiumPackage.findOne({ name: packageName });
        if (pkg && pkg.cubes) {
          cubesToCredit = pkg.cubes;
        }
      }
      const user = await User.findById(req.user._id);
      const balanceBefore = user.cubes;
      user.cubes += cubesToCredit;
      await user.save();
      // Record transaction
      const transaction = new CubeTransaction({
        userId: req.user._id,
        type: 'purchase',
        amount: cubesToCredit,
        balanceBefore,
        balanceAfter: user.cubes,
        description: `Cashfree order ${order_id}`,
        metadata: { packageName, order_id },
      });
      await transaction.save();
      console.log('[VERIFY-ORDER] Credited cubes:', { user: req.user._id, cubesToCredit, newBalance: user.cubes, transactionId: transaction._id });
      return res.json({ success: true, cubes: user.cubes });
    } else {
      console.warn('[VERIFY-ORDER] Payment not successful:', { order_id, status: response.data.order_status });
      return res.json({ success: false, status: response.data.order_status });
    }
  } catch (error) {
    console.error('Error verifying Cashfree order:', error);
    res.status(500).json({ error: error.response?.data || error.message });
  }
});

module.exports = router; 
