const express = require('express');
// Log memory usage every 30 seconds for diagnostics
setInterval(() => {
  const mem = process.memoryUsage();
  console.log('[MEMORY USAGE]', {
    rss: (mem.rss / 1024 / 1024).toFixed(2) + ' MB',
    heapTotal: (mem.heapTotal / 1024 / 1024).toFixed(2) + ' MB',
    heapUsed: (mem.heapUsed / 1024 / 1024).toFixed(2) + ' MB',
    external: (mem.external / 1024 / 1024).toFixed(2) + ' MB',
  });
}, 30000);
const mongoose = require('mongoose');
const cors = require('cors');
const cookieParser = require('cookie-parser');
require('dotenv').config();
const path = require('path');

// Disable mongoose buffering for better error handling
mongoose.set('bufferCommands', false);

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: [
    'https://hacker0x1.netlify.app', 
    'http://localhost:8080', 
    'http://127.0.0.1:3000', 
    'http://127.0.0.1:8080',
    'https://hacker0x1-7efbc.firebaseapp.com',
    'https://hacker0x1-7efbc.web.app'
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// Add headers for Firebase Auth
app.use((req, res, next) => {
  res.header('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  res.header('Cross-Origin-Embedder-Policy', 'require-corp');
  next();
});
app.use(express.json());
app.use(cookieParser());

// Debug middleware to log all requests
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`, req.body);
  next();
});

// MongoDB connection with enhanced timeout settings
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/zero-trace-academy', {
  serverSelectionTimeoutMS: 30000, // 30 seconds
  socketTimeoutMS: 45000, // 45 seconds
  connectTimeoutMS: 30000, // 30 seconds
  maxPoolSize: 10, // Maintain up to 10 socket connections
  minPoolSize: 5, // Maintain a minimum of 5 socket connections
  maxIdleTimeMS: 30000, // Close connections after 30 seconds of inactivity
})
.then(() => {
  console.log('MongoDB connected successfully');
  console.log('Database:', mongoose.connection.db.databaseName);
})
.catch((err) => {
  console.error('MongoDB connection error:', err);
  console.error('Please ensure MongoDB is running and accessible');
  process.exit(1);
});

// MongoDB connection event handlers
mongoose.connection.on('connected', () => {
  console.log('Mongoose connected to MongoDB');
});

mongoose.connection.on('error', (err) => {
  console.error('Mongoose connection error:', err);
});

mongoose.connection.on('disconnected', () => {
  console.log('Mongoose disconnected from MongoDB');
});

// Graceful shutdown
process.on('SIGINT', async () => {
  try {
    await mongoose.connection.close();
    console.log('MongoDB connection closed through app termination');
    process.exit(0);
  } catch (err) {
    console.error('Error during graceful shutdown:', err);
    process.exit(1);
  }
});

// Placeholder route
app.get('/', (req, res) => {
  res.send('hacker0x1 Academy Backend API');
});

// Test route for debugging
app.post('/api/test', (req, res) => {
  console.log('Test endpoint hit:', req.body);
  res.json({ message: 'Test endpoint working', body: req.body });
});

const authRoutes = require('./routes/auth');
const courseRoutes = require('./routes/courses');
const userRoutes = require('./routes/userRoutes');
const moduleRoutes = require('./routes/modules');
const progressRoutes = require('./routes/progress');
const certificateRoutes = require('./routes/certificates');
const adminRoutes = require('./routes/admin');
const cubeRoutes = require('./routes/cubes');
const feedbackRoutes = require('./routes/feedback');
const premiumRoutes = require('./routes/premium');
const giftRoutes = require('./routes/gifts');
const gameRoutes = require('./routes/games');
const blogRoutes = require('./routes/blogs');
const publicBlogsRoutes = require('./routes/publicBlogs');
const aiRoutes = require('./routes/ai');
const HomepageStats = require('./models/HomepageStats');

// Public homepage statistics endpoint (must be before other /api routes)
app.get('/api/homepage-stats', async (req, res) => {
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

app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/user', userRoutes);
app.use('/api/users', userRoutes); // This will handle /api/users route
app.use('/api/modules', moduleRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/cubes', cubeRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/premium', premiumRoutes);
app.use('/api/gifts', giftRoutes);
app.use('/api/games', gameRoutes);
app.use('/api/admin/blogs', blogRoutes);
app.use('/api/blogs', publicBlogsRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api', userRoutes);

// Serve uploads directory as static files
app.use('/uploads', express.static(path.join(__dirname, '../../uploads')));

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
}); 
