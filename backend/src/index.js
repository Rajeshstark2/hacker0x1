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

// Process memory monitoring
const MEMORY_THRESHOLD_WARNING = 75 * 1024 * 1024;   // 75MB
const MEMORY_THRESHOLD_CRITICAL = 100 * 1024 * 1024;  // 100MB

// Monitor process memory usage
setInterval(() => {
  const memUsage = process.memoryUsage();
  
  if (memUsage.heapUsed > MEMORY_THRESHOLD_CRITICAL) {
    console.error('CRITICAL: Memory usage exceeded 475MB');
    if (global.gc) {
      console.log('Forcing garbage collection...');
      global.gc();
    }
  } else if (memUsage.heapUsed > MEMORY_THRESHOLD_WARNING) {
    console.warn('WARNING: Memory usage exceeded 400MB');
  }
  
  // Log current memory usage
  console.log('[Memory Status]', {
    usage: (memUsage.heapUsed / 1024 / 1024).toFixed(2) + 'MB',
    total: (memUsage.heapTotal / 1024 / 1024).toFixed(2) + 'MB',
    percentUsed: ((memUsage.heapUsed / memUsage.heapTotal) * 100).toFixed(1) + '%'
  });

  // Trigger GC if heap usage percentage is above 80%
  if (memUsage.heapUsed / memUsage.heapTotal > 0.8) {
    if (global.gc) {
      console.log('Triggering GC due to high heap usage percentage');
      global.gc();
    }
  }
}, 10000); // Check more frequently - every 10 seconds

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
// Memory-aware request logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  const memBefore = process.memoryUsage();
  
  // Log after response is sent
  res.on('finish', () => {
    const memAfter = process.memoryUsage();
    const memDiff = {
      rss: ((memAfter.rss - memBefore.rss) / 1024 / 1024).toFixed(2) + ' MB',
      heap: ((memAfter.heapUsed - memBefore.heapUsed) / 1024 / 1024).toFixed(2) + ' MB'
    };
    console.log(`${req.method} ${req.path} - ${Date.now() - start}ms - Memory Δ:`, memDiff);
  });
  
  next();
});

// MongoDB connection with enhanced timeout settings
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/zero-trace-academy', {
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
  connectTimeoutMS: 10000,
  maxPoolSize: 3, // Further reduced connections
  minPoolSize: 1,
  maxIdleTimeMS: 10000,
  autoIndex: false,
  compressors: ['zlib'],
  zlibCompressionLevel: 6,
  heartbeatFrequencyMS: 30000,
  maxTimeMS: 30000, // Timeout for operations
  batchSize: 100, // Control batch size for cursors
  bufferMaxEntries: 0, // Disable buffering
  retryWrites: true,
  w: 1 // Basic write acknowledgment, // Reduce heartbeat frequency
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
// Configure garbage collection and memory management
if (global.gc) {
  setInterval(() => {
    try {
      global.gc();
      console.log('Manual garbage collection triggered');
    } catch (e) {
      console.error('Manual GC failed:', e);
    }
  }, 30000); // Run every 30 seconds
}

// Set up memory monitoring threshold
const MEMORY_THRESHOLD = 450 * 1024 * 1024; // 450MB threshold
setInterval(() => {
  const memUsage = process.memoryUsage();
  if (memUsage.heapUsed > MEMORY_THRESHOLD) {
    console.warn('Memory usage exceeded threshold, attempting cleanup');
    if (global.gc) {
      global.gc();
    }
  }
}, 10000); // Check every 10 seconds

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

// Memory cleanup middleware
app.use((req, res, next) => {
  // Clean up response data after sending
  res.on('finish', () => {
    req.body = null;
    req.rawBody = null;
    
    // Clear any large objects attached to the request
    if (req.files) {
      req.files = null;
    }
    
    if (req.file) {
      req.file = null;
    }
  });
  next();
});

// Response size monitoring middleware
app.use((req, res, next) => {
  const originalJson = res.json;
  res.json = function(body) {
    const jsonString = JSON.stringify(body);
    const sizeInMB = Buffer.byteLength(jsonString) / (1024 * 1024);
    
    if (sizeInMB > 10) { // Warning if response is larger than 10MB
      console.warn(`Large response detected: ${sizeInMB.toFixed(2)}MB for ${req.path}`);
    }
    
    return originalJson.call(this, body);
  };
  next();
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  
  // Clean up any temporary data
  if (req.tempData) {
    req.tempData = null;
  }
  
  // Force garbage collection if memory usage is high
  if (process.memoryUsage().heapUsed > 450 * 1024 * 1024) {
    if (global.gc) {
      global.gc();
    }
  }
  
  res.status(err.status || 500).json({
    message: err.message || 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err : {}
  });
});

// Root route with memory stats
app.get('/', (req, res) => {
  const memUsage = process.memoryUsage();
  res.json({
    message: 'hacker0x1 Academy Backend API',
    memoryUsage: {
      rss: (memUsage.rss / 1024 / 1024).toFixed(2) + ' MB',
      heapTotal: (memUsage.heapTotal / 1024 / 1024).toFixed(2) + ' MB',
      heapUsed: (memUsage.heapUsed / 1024 / 1024).toFixed(2) + ' MB'
    }
  });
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
