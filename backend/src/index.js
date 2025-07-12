const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const cookieParser = require('cookie-parser');
require('dotenv').config();
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: [
    'http://localhost:3000', 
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

// MongoDB connection
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/zero-trace-academy', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('MongoDB connected'))
.catch((err) => console.error('MongoDB connection error:', err));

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
app.use('/api', userRoutes);

// Serve uploads directory as static files
app.use('/uploads', express.static(path.join(__dirname, '../../uploads')));

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
}); 