const jwt = require('jsonwebtoken');
const User = require('../models/User');

const auth = async (req, res, next) => {
  try {
    console.log('Auth middleware - checking authorization header');
    const authHeader = req.header('Authorization');
    console.log('Authorization header:', authHeader ? 'Present' : 'Missing');

    const token = authHeader?.replace('Bearer ', '');

    if (!token) {
      console.error('No token provided in request');
      return res.status(401).json({ message: 'No token, authorization denied' });
    }

    console.log('Token found, verifying...');
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    console.log('Token decoded successfully, user ID:', decoded.userId);

    // Get user from token
    const user = await User.findById(decoded.userId).select('-password');
    if (!user) {
      console.error('User not found for token:', decoded.userId);
      return res.status(401).json({ message: 'Token is not valid' });
    }

    console.log('User found:', user.username);

    // Check if user is active
    if (!user.isActive) {
      console.error('User account is deactivated:', user.username);
      return res.status(401).json({ message: 'Account is deactivated' });
    }

    // Add user to request object
    req.user = user;
    console.log('Auth middleware successful, proceeding to route handler');
    next();
  } catch (err) {
    console.error('Auth middleware error:', err);
    if (err.name === 'JsonWebTokenError') {
      console.error('Invalid JWT token');
      return res.status(401).json({ message: 'Token is not valid' });
    }
    if (err.name === 'TokenExpiredError') {
      console.error('JWT token expired');
      return res.status(401).json({ message: 'Token expired' });
    }
    console.error('Unknown auth error:', err.message);
    res.status(401).json({ message: 'Token is not valid' });
  }
};

module.exports = auth; 