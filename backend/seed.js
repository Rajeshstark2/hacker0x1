const mongoose = require('mongoose');
require('dotenv').config();

// Import models
const User = require('./src/models/User');
const Course = require('./src/models/Course');
const Module = require('./src/models/Module');
const ReferralTier = require('./src/models/ReferralTier');
const ReferralConfig = require('./src/models/ReferralConfig');
const PremiumPackage = require('./src/models/PremiumPackage');
const bcrypt = require('bcrypt');

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/hacker0x1', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const seedData = async () => {
  try {
    console.log('Starting database seeding...');

    // Clear existing data
    await User.deleteMany({});
    await Course.deleteMany({});
    await Module.deleteMany({});
    await ReferralTier.deleteMany({});
    await ReferralConfig.deleteMany({});
    await PremiumPackage.deleteMany({});

    console.log('Cleared existing data');

    // Create admin user
    const hashedPassword = await bcrypt.hash('admin123', 10);
    const adminUser = new User({
      name: 'Admin User',
      username: 'admin',
      email: 'admin@zerotrace.com',
      password: hashedPassword,
      role: 'admin',
      isActive: true,
      cubes: 1000
    });
    await adminUser.save();
    console.log('Created admin user');

    // Create regular user
    const userPassword = await bcrypt.hash('user123', 10);
    const regularUser = new User({
      name: 'John Doe',
      username: 'johndoe',
      email: 'john@example.com',
      password: userPassword,
      role: 'user',
      isActive: true,
      cubes: 50
    });
    await regularUser.save();
    console.log('Created regular user');

    // Create referral tiers
    const referralTiers = [
      {
        name: 'Bronze',
        minReferrals: 0,
        maxReferrals: 4,
        rewardCubes: 10,
        rewardPercentage: 5
      },
      {
        name: 'Silver',
        minReferrals: 5,
        maxReferrals: 9,
        rewardCubes: 25,
        rewardPercentage: 10
      },
      {
        name: 'Gold',
        minReferrals: 10,
        maxReferrals: 19,
        rewardCubes: 50,
        rewardPercentage: 15
      },
      {
        name: 'Platinum',
        minReferrals: 20,
        maxReferrals: 999,
        rewardCubes: 100,
        rewardPercentage: 20
      }
    ];

    for (const tier of referralTiers) {
      await new ReferralTier(tier).save();
    }
    console.log('Created referral tiers');

    // Create referral config
    const referralConfig = new ReferralConfig({
      isEnabled: true,
      signupReward: 20,
      referralCodeLength: 8,
      maxReferralsPerUser: 50
    });
    await referralConfig.save();
    console.log('Created referral config');

    // Create premium packages
    const premiumPackages = [
      {
        name: 'Starter Pack',
        cubes: 100,
        price: 9.99,
        description: 'Perfect for beginners',
        isActive: true,
        features: ['100 Cubes', 'Basic Support', '7-day validity']
      },
      {
        name: 'Pro Pack',
        cubes: 500,
        price: 39.99,
        description: 'Great value for regular users',
        isActive: true,
        features: ['500 Cubes', 'Priority Support', '30-day validity', 'Bonus 50 cubes']
      },
      {
        name: 'Premium Pack',
        cubes: 1000,
        price: 69.99,
        description: 'Best value for power users',
        isActive: true,
        features: ['1000 Cubes', '24/7 Support', '90-day validity', 'Bonus 200 cubes', 'Exclusive content']
      }
    ];

    for (const pkg of premiumPackages) {
      await new PremiumPackage(pkg).save();
    }
    console.log('Created premium packages');

    // Create sample courses
    const courses = [
      {
        title: 'Introduction to Cybersecurity',
        description: 'Learn the fundamentals of cybersecurity and digital safety',
        instructor: 'Dr. Sarah Johnson',
        price: 0,
        type: 'free',
        level: 'beginner',
        duration: '4 hours',
        xp: 200,
        thumbnail: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=400',
        tags: ['cybersecurity', 'beginner', 'free'],
        isTrending: true,
        isNew: true
      },
      {
        title: 'Advanced Penetration Testing',
        description: 'Master the art of ethical hacking and penetration testing',
        instructor: 'Mike Chen',
        price: 50,
        type: 'premium',
        level: 'advanced',
        duration: '12 hours',
        xp: 500,
        thumbnail: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=400',
        tags: ['penetration-testing', 'advanced', 'premium'],
        isTrending: true,
        isNew: false
      },
      {
        title: 'Network Security Fundamentals',
        description: 'Understand network security principles and best practices',
        instructor: 'Lisa Rodriguez',
        price: 25,
        type: 'premium',
        level: 'intermediate',
        duration: '8 hours',
        xp: 300,
        thumbnail: 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=400',
        tags: ['network-security', 'intermediate', 'premium'],
        isTrending: false,
        isNew: true
      }
    ];

    const savedCourses = [];
    for (const course of courses) {
      const savedCourse = await new Course(course).save();
      savedCourses.push(savedCourse);
    }
    console.log('Created sample courses');

    // Create modules for each course
    for (let i = 0; i < savedCourses.length; i++) {
      const course = savedCourses[i];
      const moduleCount = i === 0 ? 4 : 6; // First course has 4 modules, others have 6
      
      for (let j = 1; j <= moduleCount; j++) {
        const module = new Module({
          courseId: course._id,
          title: `Module ${j}: ${getModuleTitle(course.title, j)}`,
          description: `This is module ${j} of ${course.title}`,
          type: j % 2 === 0 ? 'quiz' : 'video',
          order: j,
          duration: j * 15, // 15 minutes per module
          content: j % 2 === 0 ? getQuizContent() : getVideoContent(),
          isActive: true
        });
        await module.save();
      }
      console.log(`Created ${moduleCount} modules for ${course.title}`);
    }

    console.log('Database seeding completed successfully!');
    console.log('\nSample data created:');
    console.log('- Admin user: admin@zerotrace.com / admin123');
    console.log('- Regular user: john@example.com / user123');
    console.log('- 3 sample courses with modules');
    console.log('- Referral tiers and configuration');
    console.log('- Premium packages');

  } catch (error) {
    console.error('Error seeding database:', error);
  } finally {
    mongoose.connection.close();
  }
};

function getModuleTitle(courseTitle, moduleNumber) {
  const titles = {
    'Introduction to Cybersecurity': [
      'What is Cybersecurity?',
      'Common Threats and Attacks',
      'Password Security',
      'Safe Browsing Practices'
    ],
    'Advanced Penetration Testing': [
      'Reconnaissance Techniques',
      'Vulnerability Assessment',
      'Exploitation Methods',
      'Post-Exploitation',
      'Reporting and Documentation',
      'Legal and Ethical Considerations'
    ],
    'Network Security Fundamentals': [
      'Network Architecture Basics',
      'Firewalls and IDS/IPS',
      'VPN and Remote Access',
      'Wireless Security',
      'Network Monitoring',
      'Incident Response'
    ]
  };
  
  return titles[courseTitle]?.[moduleNumber - 1] || `Module ${moduleNumber}`;
}

function getQuizContent() {
  return {
    questions: [
      {
        question: 'What is the primary goal of cybersecurity?',
        options: [
          'To make systems faster',
          'To protect information and systems from threats',
          'To reduce costs',
          'To improve user experience'
        ],
        correctAnswer: 1,
        explanation: 'Cybersecurity aims to protect information and systems from various threats.'
      }
    ],
    passingScore: 70
  };
}

function getVideoContent() {
  return {
    videoUrl: 'https://example.com/sample-video.mp4',
    transcript: 'This is a sample video transcript...',
    resources: [
      {
        title: 'Additional Reading',
        url: 'https://example.com/reading-material.pdf'
      }
    ]
  };
}

// Run the seed function
seedData(); 