const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ReferralConfig = require('../models/ReferralConfig');
const ReferralTier = require('../models/ReferralTier');
const CubeTransaction = require('../models/CubeTransaction');
const { generateUniqueReferralCode, isValidReferralCode } = require('../utils/referralCode');
const admin = require('../firebase');
const router = express.Router();

// Test endpoint for connectivity
router.get('/test', (req, res) => {
  res.json({
    message: 'Backend connectivity test successful',
    timestamp: new Date().toISOString(),
    status: 'OK'
  });
});

// Register new user
router.post('/register', async (req, res) => {
  try {
    const idToken = req.headers.authorization?.split('Bearer ')[1];
    if (!idToken) {
      return res.status(401).json({ message: 'No token provided' });
    }
    const decoded = await admin.auth().verifyIdToken(idToken);
    const { uid, email } = decoded;
    const { fullName, username, referralCode } = req.body;

    console.log('Registration attempt:', { email, uid, fullName });

    // Generate a unique username if not provided or if duplicate
    let baseUsername = (username || fullName || email.split('@')[0] || 'user').toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (!baseUsername) baseUsername = 'user';
    let finalUsername = baseUsername;
    let usernameExists = await User.findOne({ username: finalUsername });
    let suffix = 1;
    while (usernameExists) {
      finalUsername = `${baseUsername}${suffix}`;
      usernameExists = await User.findOne({ username: finalUsername });
      suffix++;
    }

    // Validate username format (alphanumeric and underscores only)
    const usernameRegex = /^[a-zA-Z0-9_]+$/;
    if (!usernameRegex.test(finalUsername)) {
      return res.status(400).json({ message: 'Username can only contain letters, numbers, and underscores' });
    }

    // Validate referral code format if provided
    if (referralCode) {
      if (!isValidReferralCode(referralCode)) {
        return res.status(400).json({ message: 'Invalid referral code format. Expected format: h0x1-username' });
      }
    }

    // Check if user already exists
    let user = await User.findOne({ $or: [{ email }, { username: finalUsername }, { firebaseUid: uid }] });
    if (user) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Get default cubes from config
    const config = await ReferralConfig.findOne();
    const defaultCubes = config?.cubesForNewUser || 10;

    // Generate unique branded referral code
    const referralCodeGenerated = await generateUniqueReferralCode(
      finalUsername,
      async (code) => {
        const existingUser = await User.findOne({ referralCode: code });
        return !!existingUser;
      }
    );

    // Create new user
    user = new User({
      name: fullName,
      username: finalUsername,
      email,
      firebaseUid: uid,
      role: 'student',
      isActive: true,
      cubes: defaultCubes,
      referralCode: referralCodeGenerated
    });

    // Process referral if provided
    if (referralCode) {
      const referrer = await User.findOne({ referralCode });
      if (referrer) {
        const config = await ReferralConfig.findOne();
        if (config) {
          // Increment referral count first
          referrer.referralCount += 1;

          // Give referral reward to referrer
          // First check for tier-based reward
          const referrerTier = await ReferralTier.findOne({
            referralsRequired: { $lte: referrer.referralCount }
          }).sort({ referralsRequired: -1 });

          let referrerReward = 0;
          if (referrerTier) {
            referrerReward = referrerTier.cubesReward;
          } else {
            // Fallback to basic referral reward from config if no tier found
            referrerReward = config.cubesForReferrer || 5;
          }

          referrer.cubes += referrerReward;
          await referrer.save();

          // Record referrer's transaction
          const referrerTransaction = new CubeTransaction({
            userId: referrer._id,
            type: 'earn',
            amount: referrerReward,
            balanceBefore: referrer.cubes - referrerReward,
            balanceAfter: referrer.cubes,
            description: `Referral reward for ${user.username}`,
            relatedItem: {
              type: 'referral',
              itemId: user._id,
              itemName: user.username
            }
          });
          await referrerTransaction.save();

          // Set referrer for new user
          user.referrer = referrer._id;
        }
      }
    }

    await user.save();

    // Record default cubes transaction
    const defaultTransaction = new CubeTransaction({
      userId: user._id,
      type: 'earn',
      amount: defaultCubes,
      balanceBefore: 0,
      balanceAfter: defaultCubes,
      description: 'Default signup cubes',
      relatedItem: {
        type: 'signup',
        itemId: user._id,
        itemName: 'Account Creation'
      }
    });
    await defaultTransaction.save();
    console.log('User created successfully:', { email, uid, username: finalUsername });

    // Generate JWT token
    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '7d' }
    );

    // Return user data (without password)
    const userResponse = {
      _id: user._id,
      name: user.name,
      username: user.username,
      email: user.email,
      role: user.role,
      cubes: user.cubes,
      referralCode: user.referralCode,
      isActive: user.isActive,
      createdAt: user.createdAt
    };

    res.status(201).json({
      message: 'User registered successfully',
      user: userResponse,
      token,
      totalCubes: user.cubes
    });
  } catch (err) {
    console.error('Registration error:', err);
    console.error('Error stack:', err.stack);
    
    // Handle specific MongoDB errors
    if (err.code === 11000) {
      const field = Object.keys(err.keyPattern)[0];
      return res.status(400).json({ 
        message: `${field.charAt(0).toUpperCase() + field.slice(1)} already exists` 
      });
    }
    
    if (err.name === 'ValidationError') {
      const errors = Object.values(err.errors).map(e => e.message);
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors 
      });
    }
    
    res.status(500).json({ message: 'Server error during registration' });
  }
});

// Login user
router.post('/login', async (req, res) => {
  try {
    const idToken = req.headers.authorization?.split('Bearer ')[1];
    if (!idToken) {
      return res.status(401).json({ message: 'No token provided' });
    }
    const decoded = await admin.auth().verifyIdToken(idToken);
    const { uid, email, email_verified } = decoded;

    // Check if email is verified
    if (!email_verified) {
      return res.status(401).json({ 
        message: 'Please verify your email before logging in',
        code: 'EMAIL_NOT_VERIFIED',
        email: email
      });
    }

    // Find user by firebaseUid first, then fallback to email
    let user = await User.findOne({ firebaseUid: uid });
    if (!user) {
      console.log(`No user found with firebaseUid: ${uid}, trying email: ${email}`);
      // Fallback: try to find user by email and update with firebaseUid
      user = await User.findOne({ email: email });
      if (user) {
        console.log(`Found user by email, updating firebaseUid`);
        user.firebaseUid = uid;
        await user.save();
      } else {
        console.log(`No user found with email: ${email}`);
        return res.status(404).json({ message: 'User not found in MongoDB. Please register first.' });
      }
    }
    if (!user.isActive) {
      return res.status(401).json({ message: 'Account is deactivated' });
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '7d' }
    );

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Return user data (without password)
    const userResponse = {
      _id: user._id,
      name: user.name,
      username: user.username,
      email: user.email,
      role: user.role,
      cubes: user.cubes,
      referralCode: user.referralCode,
      isActive: user.isActive,
      lastLogin: user.lastLogin,
      createdAt: user.createdAt
    };

    res.json({
      message: 'Login successful',
      user: userResponse,
      token
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Server error during login' });
  }
});

// Resend verification email
router.post('/resend-verification', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Get Firebase user
    const firebaseUser = await admin.auth().getUserByEmail(email);
    if (firebaseUser.emailVerified) {
      return res.status(400).json({ message: 'Email is already verified' });
    }

    // Send verification email using Firebase Admin SDK with better settings
    const actionCodeSettings = {
      url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/login`,
      handleCodeInApp: false,
      // Add these settings for better deliverability
      iOS: {
        bundleId: 'com.hacker0x1.app'
      },
      android: {
        packageName: 'com.hacker0x1.app',
        installApp: true,
        minimumVersion: '12'
      },
      dynamicLinkDomain: process.env.DYNAMIC_LINK_DOMAIN || undefined
    };

    await admin.auth().generateEmailVerificationLink(email, actionCodeSettings);

    res.json({ 
      message: 'Verification email sent successfully',
      email: email,
      note: 'If you don\'t see the email, check your spam folder'
    });
  } catch (err) {
    console.error('Resend verification error:', err);
    res.status(500).json({ message: 'Server error sending verification email' });
  }
});

// Verify token
router.get('/verify', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ message: 'No token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    const user = await User.findById(decoded.userId).select('-password');
    
    if (!user) {
      return res.status(401).json({ message: 'Invalid token' });
    }

    if (!user.isActive) {
      return res.status(401).json({ message: 'Account is deactivated' });
    }

    res.json({
      message: 'Token is valid',
      user
    });

  } catch (err) {
    console.error('Token verification error:', err);
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({ message: 'Invalid token' });
    }
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token expired' });
    }
    res.status(500).json({ message: 'Server error during token verification' });
  }
});

// Refresh token
router.post('/refresh', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ message: 'No token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    const user = await User.findById(decoded.userId).select('-password');
    
    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Invalid token' });
    }

    // Generate new token
    const newToken = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Token refreshed successfully',
      token: newToken,
      user
    });

  } catch (err) {
    console.error('Token refresh error:', err);
    res.status(401).json({ message: 'Invalid token' });
  }
});

// Forgot password
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      // Don't reveal if email exists or not for security
      return res.json({ message: 'If the email exists, a reset link has been sent' });
    }

    // Generate reset token
    const resetToken = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '1h' }
    );

    // Store reset token in user document (you might want to add a resetToken field to User model)
    user.resetToken = resetToken;
    user.resetTokenExpires = new Date(Date.now() + 3600000); // 1 hour
    await user.save();

    // Here you would typically send an email with the reset link
    // For now, we'll just return the token (in production, send via email)
    res.json({ 
      message: 'Password reset link sent to email',
      resetToken // Remove this in production
    });

  } catch (err) {
    console.error('Forgot password error:', err);
    res.status(500).json({ message: 'Server error during password reset' });
  }
});

// Reset password
router.post('/reset-password', async (req, res) => {
  try {
    const { resetToken, newPassword } = req.body;

    if (!resetToken || !newPassword) {
      return res.status(400).json({ message: 'Reset token and new password are required' });
    }

    const decoded = jwt.verify(resetToken, process.env.JWT_SECRET || 'your-secret-key');
    const user = await User.findById(decoded.userId);

    if (!user || user.resetToken !== resetToken || user.resetTokenExpires < new Date()) {
      return res.status(400).json({ message: 'Invalid or expired reset token' });
    }

    // Hash new password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

    // Update password and clear reset token
    user.password = hashedPassword;
    user.resetToken = undefined;
    user.resetTokenExpires = undefined;
    await user.save();

    res.json({ message: 'Password reset successfully' });

  } catch (err) {
    console.error('Reset password error:', err);
    if (err.name === 'JsonWebTokenError') {
      return res.status(400).json({ message: 'Invalid reset token' });
    }
    res.status(500).json({ message: 'Server error during password reset' });
  }
});

// Change password (authenticated user)
router.post('/change-password', async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    // Verify current password
    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
    if (!isCurrentPasswordValid) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    // Hash new password
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

    // Update password
    user.password = hashedPassword;
    await user.save();

    res.json({ message: 'Password changed successfully' });

  } catch (err) {
    console.error('Change password error:', err);
    res.status(500).json({ message: 'Server error during password change' });
  }
});

// Logout (client-side token removal, but we can track it)
router.post('/logout', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
      const user = await User.findById(decoded.userId);
      
      if (user) {
        user.lastLogout = new Date();
        await user.save();
      }
    }

    res.json({ message: 'Logged out successfully' });

  } catch (err) {
    console.error('Logout error:', err);
    res.json({ message: 'Logged out successfully' });
  }
});

// Check if referral code exists
router.get('/check-referral-code', async (req, res) => {
  try {
    const { code } = req.query;
    if (!code) {
      return res.status(400).json({ exists: false, message: 'No code provided' });
    }
    // Use case-insensitive regex for matching
    const user = await User.findOne({ referralCode: { $regex: `^${code}$`, $options: 'i' } });
    res.json({ exists: !!user });
  } catch (err) {
    res.status(500).json({ exists: false, message: 'Server error' });
  }
});

// Alternative: Custom email verification (optional)
router.post('/send-custom-verification', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Generate verification token
    const verificationToken = jwt.sign(
      { userId: user._id, email: user.email },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '24h' }
    );

    // Send custom email (you can integrate with SendGrid, Nodemailer, etc.)
    // For now, we'll just return success
    res.json({ 
      message: 'Custom verification email sent successfully',
      email: email,
      note: 'This is a placeholder for custom email service integration'
    });
  } catch (err) {
    console.error('Custom verification error:', err);
    res.status(500).json({ message: 'Server error sending verification email' });
  }
});

module.exports = router; 