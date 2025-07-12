const mongoose = require('mongoose');
const User = require('./src/models/User');
const Course = require('./src/models/Course');
const Feedback = require('./src/models/Feedback');
const bcrypt = require('bcrypt');

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/hacker0x1', {
  useNewUrlParser: true,
  useUnifiedTopology: true
});

async function seedSampleData() {
  try {
    console.log('Starting to seed sample data...');
    
    // Create sample users
    const hashedPassword = await bcrypt.hash('password123', 10);
    
    const users = await User.insertMany([
      {
        name: 'John Doe',
        username: 'johndoe',
        email: 'john@example.com',
        password: hashedPassword,
        role: 'user',
        cubes: 100,
        referralCount: 5
      },
      {
        name: 'Jane Smith',
        username: 'janesmith',
        email: 'jane@example.com',
        password: hashedPassword,
        role: 'user',
        cubes: 75,
        referralCount: 3
      },
      {
        name: 'Admin User',
        username: 'admin',
        email: 'admin@example.com',
        password: hashedPassword,
        role: 'admin',
        cubes: 1000,
        referralCount: 20
      }
    ]);
    
    console.log('Users created:', users.length);
    
    // Create sample courses
    const courses = await Course.insertMany([
      {
        title: 'Introduction to Cybersecurity',
        description: 'Learn the basics of cybersecurity',
        instructor: 'Dr. Security',
        duration: '8 weeks',
        difficulty: 'Beginner',
        price: 0,
        isActive: true,
        modules: []
      },
      {
        title: 'Advanced Penetration Testing',
        description: 'Master the art of penetration testing',
        instructor: 'Hack Master',
        duration: '12 weeks',
        difficulty: 'Advanced',
        price: 50,
        isActive: true,
        modules: []
      },
      {
        title: 'Network Security Fundamentals',
        description: 'Understand network security principles',
        instructor: 'Net Guru',
        duration: '10 weeks',
        difficulty: 'Intermediate',
        price: 25,
        isActive: true,
        modules: []
      }
    ]);
    
    console.log('Courses created:', courses.length);
    
    // Create sample feedback
    const feedback = await Feedback.insertMany([
      {
        userId: users[0]._id,
        courseId: courses[0]._id,
        rating: 5,
        comment: 'Excellent course for beginners!',
        isAnonymous: false
      },
      {
        userId: users[1]._id,
        courseId: courses[0]._id,
        rating: 4,
        comment: 'Very informative and well-structured.',
        isAnonymous: false
      },
      {
        userId: users[0]._id,
        courseId: courses[1]._id,
        rating: 5,
        comment: 'Challenging but rewarding course.',
        isAnonymous: false
      },
      {
        userId: users[1]._id,
        courseId: courses[2]._id,
        rating: 4,
        comment: 'Great content and practical examples.',
        isAnonymous: false
      }
    ]);
    
    console.log('Feedback created:', feedback.length);
    
    console.log('Sample data seeded successfully!');
    console.log('You can now test the API endpoints.');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding sample data:', error);
    process.exit(1);
  }
}

seedSampleData(); 