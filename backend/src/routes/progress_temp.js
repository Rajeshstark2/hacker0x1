const express = require('express');
const mongoose = require('mongoose');
const auth = require('../middleware/auth');
const UserProgress = require('../models/UserProgress');
const User = require('../models/User');
const Course = require('../models/Course');
const Module = require('../models/Module');
const CubeTransaction = require('../models/CubeTransaction');
const Certificate = require('../models/Certificate');
const XpTransaction = require('../models/XpTransaction');
const router = express.Router();

// Helper function to check course completion and generate certificate
async function checkAndGenerateCertificate(userId, courseId) {
  try {
    // Check if certificate already exists
    const existingCertificate = await Certificate.findOne({ userId, courseId });
    if (existingCertificate) {
      return null; // Certificate already exists
    }

    // Check if all modules are completed
    const totalModules = await Module.countDocuments({ courseId });
    const completedModules = await UserProgress.countDocuments({
      userId,
      courseId,
      completed: true
    });

    if (completedModules >= totalModules && totalModules > 0) {
      // User has completed all modules, generate certificate
      const user = await User.findById(userId);
      const course = await Course.findById(courseId);

      if (user && course) {
        const certificate = new Certificate({
          userId,
          courseId,
          certificateNumber: `CERT-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          issuedDate: new Date(),
          courseName: course.title,
          userName: user.name,
          completionDate: new Date()
        });

        await certificate.save();
        console.log(`Certificate generated for user ${user.name} for course ${course.title}`);
        return certificate;
      }
    }
    return null;
  } catch (error) {
    console.error('Error generating certificate:', error);
    return null;
  }
}

// Get user progress for a specific course
router.get('/user/:userId/course/:courseId', async (req, res) => {
  try {
    const { userId, courseId } = req.params;
    
    const progress = await UserProgress.find({ userId, courseId })
      .populate('moduleId', 'title type order')
      .sort({ 'moduleId.order': 1 });
    
    res.json(progress);
  } catch (err) {
    console.error('Error fetching user progress:', err);
    res.status(500).json({ message: 'Server error while fetching progress' });
  }
});

// Get all progress for a user
router.get('/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    
    const progress = await UserProgress.find({ userId })
      .populate('courseId', 'title instructor thumbnail')
      .populate('moduleId', 'title type order')
      .sort({ createdAt: -1 });
    
    res.json(progress);
  } catch (err) {
    console.error('Error fetching user progress:', err);
    res.status(500).json({ message: 'Server error while fetching progress' });
  }
});

// Get course progress for specific course (for course detail page)
router.get('/course/:courseId', auth, async (req, res) => {
  try {
    const { courseId } = req.params;
    const userId = req.user.userId;
    
    // Get all modules for this course
    const modules = await Module.find({ courseId }).select('title description').sort({ order: 1 });
    
    // Get user's progress for each module
    const userProgress = await UserProgress.find({ userId, courseId }).select('moduleId completed score');
    
    // Map progress to modules
    const modulesWithProgress = modules.map(module => {
      const progress = userProgress.find(p => p.moduleId.toString() === module._id.toString());
      return {
        _id: module._id,
        title: module.title,
        description: module.description,
        completed: progress ? progress.completed : false,
        score: progress ? progress.score : 0
      };
    });
    
    // Calculate overall completion
    const completedModules = modulesWithProgress.filter(m => m.completed).length;
    const completionPercentage = modules.length > 0 ? Math.round((completedModules / modules.length) * 100) : 0;
    
    // Check if user is enrolled - check both unlockedCourses and progress records
    const user = await User.findById(userId);
    const hasUnlockedCourse = user?.unlockedCourses?.some(id => id.toString() === courseId.toString());
    const hasProgressRecords = userProgress.length > 0;
    const enrolled = hasUnlockedCourse || hasProgressRecords;
    
    console.log(`Debug enrollment for user ${userId}, course ${courseId}:`);
    console.log(`  - hasUnlockedCourse: ${hasUnlockedCourse}`);
    console.log(`  - hasProgressRecords: ${hasProgressRecords}`);
    console.log(`  - enrolled: ${enrolled}`);
    console.log(`  - unlockedCourses:`, user?.unlockedCourses?.map(id => id.toString()));
    
    // Check if course is completed
    const completed = completionPercentage === 100;
    
    // Check if certificate is available
    const certificate = await Certificate.findOne({ userId, courseId });
    const certificateAvailable = completed && certificate;
    
    res.json({
      enrolled,
      completed,
      completionPercentage,
      modules: modulesWithProgress,
      certificateAvailable: !!certificateAvailable
    });
    
  } catch (err) {
    console.error('Error fetching course progress:', err);
    res.status(500).json({ message: 'Server error while fetching course progress' });
  }
});

// Enroll user in a course
router.post('/enroll', auth, async (req, res) => {
  try {
    const { courseId } = req.body;
    const userId = req.user.userId;
    
    if (!courseId) {
      return res.status(400).json({ message: 'Course ID is required' });
    }
    
    // Check if course exists
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    
    // Check if user is already enrolled
    const user = await User.findById(userId);
    const existingProgress = await UserProgress.findOne({ userId, courseId });
    const hasUnlockedCourse = user?.unlockedCourses?.includes(courseId);
    
    if (existingProgress || hasUnlockedCourse) {
      return res.status(400).json({ message: 'Already enrolled in this course' });
    }
    
    // Add course to user's unlocked courses
    if (!hasUnlockedCourse) {
      await User.findByIdAndUpdate(userId, {
        $addToSet: { unlockedCourses: courseId }
      });
    }
    
    // Get first module to create initial progress
    const firstModule = await Module.findOne({ courseId }).sort({ order: 1 });
    if (firstModule) {
      const initialProgress = new UserProgress({
        userId,
        courseId,
        moduleId: firstModule._id,
        completed: false,
        score: 0,
        attempts: 0,
        lessonProgress: []
      });
      await initialProgress.save();
    }
    
    res.json({ message: 'Successfully enrolled in course' });
    
  } catch (err) {
    console.error('Error enrolling in course:', err);
    res.status(500).json({ message: 'Server error while enrolling in course' });
  }
});

// Update or create progress for a module
router.post('/update', async (req, res) => {
  try {
    const { userId, courseId, moduleId, completed, score, attempts } = req.body;
    
    if (!userId || !courseId || !moduleId) {
      return res.status(400).json({ message: 'Missing required fields' });
    }
    
    // Find existing progress or create new
    let progress = await UserProgress.findOne({ userId, courseId, moduleId });
    
    if (progress) {
      // Update existing progress
      progress.completed = completed !== undefined ? completed : progress.completed;
      progress.score = score !== undefined ? score : progress.score;
      progress.attempts = attempts !== undefined ? attempts : progress.attempts + 1;
      progress.lastAttempted = new Date();
    } else {
      // Create new progress
      progress = new UserProgress({
        userId,
        courseId,
        moduleId,
        completed: completed || false,
        score: score || 0,
        attempts: attempts || 1,
        lastAttempted: new Date(),
        lessonProgress: []
      });
    }
    
    await progress.save();
    
    // Check for course completion and generate certificate if needed
    let certificateGenerated = null;
    if (completed) {
      certificateGenerated = await checkAndGenerateCertificate(userId, courseId);
    }
    
    // If completed and score is high enough, award XP and cubes
    if (completed && score >= 70) {
      const course = await Course.findById(courseId);
      const user = await User.findById(userId);
      
      if (course && user) {
        // Award XP
        const oldXp = user.xp || 0;
        const xpEarned = course.xp || 0;
        user.xp = oldXp + xpEarned;
        
        // Record XP transaction
        if (xpEarned > 0) {
          const xpTransaction = new XpTransaction({
            userId,
            type: 'earn',
            amount: xpEarned,
            balanceBefore: oldXp,
            balanceAfter: user.xp,
            description: `Completed ${course.title} - ${xpEarned} XP earned`,
            relatedItem: {
              type: 'course',
              itemId: courseId,
              itemName: course.title
            }
          });
          await xpTransaction.save();
        }
        
        // Award cubes for completion
        const cubesEarned = Math.floor(xpEarned / 10); // 1 cube per 10 XP
        
        if (cubesEarned > 0) {
          const oldCubes = user.cubes;
          user.cubes += cubesEarned;
          await user.save();
          
          // Record cube transaction
          const transaction = new CubeTransaction({
            userId,
            type: 'earn',
            amount: cubesEarned,
            balanceBefore: oldCubes,
            balanceAfter: user.cubes,
            description: `Completed ${course.title} - ${cubesEarned} cubes earned`,
            relatedItem: {
              type: 'course',
              itemId: courseId,
              itemName: course.title
            }
          });
          await transaction.save();
        } else {
          await user.save();
        }
      }
    }
    
    // Return updated progress and user XP/cubes
    const updatedUser = await User.findById(userId);
    const response = { 
      message: 'Progress updated successfully', 
      progress, 
      xp: updatedUser.xp, 
      cubes: updatedUser.cubes 
    };
    
    // Include certificate information if one was generated
    if (certificateGenerated) {
      response.certificateGenerated = true;
      response.certificate = certificateGenerated;
      response.message = 'Progress updated successfully. Congratulations! Certificate generated for course completion.';
    }
    
    res.json(response);
  } catch (err) {
    console.error('Error updating progress:', err);
    res.status(500).json({ message: 'Server error while updating progress' });
  }
});

// Get user's XP transaction history
router.get('/xp-history/:userId', auth, async (req, res) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 50 } = req.query;
    
    // Verify user can access this data (either their own or admin)
    if (req.user.userId !== userId && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }
    
    const xpTransactions = await XpTransaction.find({ userId })
      .sort({ timestamp: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .populate('relatedItem.itemId', 'title name')
      .lean();
    
    const total = await XpTransaction.countDocuments({ userId });
    
    res.json({
      transactions: xpTransactions,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
    
  } catch (err) {
    console.error('Error fetching XP history:', err);
    res.status(500).json({ message: 'Server error while fetching XP history' });
  }
});

// Backfill XP transactions for existing user XP (admin only)
router.post('/backfill-xp-transactions', async (req, res) => {
  try {
    // Get all users with XP
    const users = await User.find({ xp: { $gt: 0 } });
    
    for (const user of users) {
      // Check if they already have XP transactions
      const existingTransactions = await XpTransaction.countDocuments({ userId: user._id });
      
      if (existingTransactions === 0 && user.xp > 0) {
        // Create a backfill transaction for their current XP
        const backfillTransaction = new XpTransaction({
          userId: user._id,
          type: 'earn',
          amount: user.xp,
          balanceBefore: 0,
          balanceAfter: user.xp,
          description: 'Initial XP (backfilled from existing data)',
          relatedItem: {
            type: 'manual',
            itemName: 'Backfill'
          }
        });
        await backfillTransaction.save();
      }
    }
    
    res.json({ message: 'XP transactions backfilled successfully' });
  } catch (err) {
    console.error('Error backfilling XP transactions:', err);
    res.status(500).json({ message: 'Server error while backfilling XP transactions' });
  }
});

// Get course completion statistics
router.get('/course/:courseId/stats', async (req, res) => {
  try {
    const { courseId } = req.params;
    
    const totalModules = await Module.countDocuments({ courseId });
    const totalEnrollments = await UserProgress.distinct('userId', { courseId });
    const completedEnrollments = await UserProgress.distinct('userId', { 
      courseId, 
      completed: true 
    });
    
    const avgScore = await UserProgress.aggregate([
      { $match: { courseId: mongoose.Types.ObjectId(courseId) } },
      { $group: { _id: null, avgScore: { $avg: '$score' } } }
    ]);
    
    res.json({
      totalModules,
      totalEnrollments: totalEnrollments.length,
      completedEnrollments: completedEnrollments.length,
      completionRate: totalEnrollments.length > 0 ? 
        (completedEnrollments.length / totalEnrollments.length * 100).toFixed(2) : 0,
      avgScore: avgScore[0]?.avgScore || 0
    });
  } catch (err) {
    console.error('Error fetching course stats:', err);
    res.status(500).json({ message: 'Server error while fetching course stats' });
  }
});

// Get user's overall progress statistics
router.get('/user/:userId/stats', async (req, res) => {
  try {
    const { userId } = req.params;
    
    const totalCourses = await UserProgress.distinct('courseId', { userId });
    const completedCourses = await UserProgress.distinct('courseId', { 
      userId, 
      completed: true 
    });
    
    const totalModules = await UserProgress.countDocuments({ userId });
    const completedModules = await UserProgress.countDocuments({ 
      userId, 
      completed: true 
    });
    
    const avgScore = await UserProgress.aggregate([
      { $match: { userId: mongoose.Types.ObjectId(userId) } },
      { $group: { _id: null, avgScore: { $avg: '$score' } } }
    ]);
    
    res.json({
      totalCourses: totalCourses.length,
      completedCourses: completedCourses.length,
      totalModules,
      completedModules,
      completionRate: totalModules > 0 ? 
        (completedModules / totalModules * 100).toFixed(2) : 0,
      avgScore: avgScore[0]?.avgScore || 0
    });
  } catch (err) {
    console.error('Error fetching user stats:', err);
    res.status(500).json({ message: 'Server error while fetching user stats' });
  }
});

// Start course progress
router.post('/start-course/:courseId', auth, async (req, res) => {
  try {
    const { courseId } = req.params;
    const { userId } = req.body;
    
    // Check if course exists
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    
    // Check if user already has progress for this course
    const existingProgress = await UserProgress.findOne({ userId, courseId });
    if (existingProgress) {
      return res.json({ message: 'Course already started', progress: existingProgress });
    }
    
    // Get course modules
    const modules = await Module.find({ courseId }).sort({ order: 1 });
    
    // Create initial progress entries for all modules
    const progressEntries = modules.map(module => ({
      userId,
      courseId,
      moduleId: module._id,
      completed: false,
      score: 0,
      attempts: 0,
      lessonProgress: []
    }));
    
    await UserProgress.insertMany(progressEntries);
    
    res.json({ 
      message: 'Course started successfully',
      modulesCount: modules.length
    });
  } catch (err) {
    console.error('Error starting course:', err);
    res.status(500).json({ message: 'Server error while starting course' });
  }
});

// Get lesson progress
router.get('/lesson/:moduleId/:lessonIndex', auth, async (req, res) => {
  try {
    const { moduleId, lessonIndex } = req.params;
    const { userId } = req.query;
    
    const progress = await UserProgress.findOne({ userId, moduleId });
    
    res.json({
      progress: progress || null,
      lessonIndex: parseInt(lessonIndex)
    });
  } catch (err) {
    console.error('Error fetching lesson progress:', err);
    res.status(500).json({ message: 'Server error while fetching lesson progress' });
  }
});

// Update or create lesson progress
router.post('/lesson/:moduleId/:lessonIndex', auth, async (req, res) => {
  try {
    const { userId } = req.body;
    const { moduleId, lessonIndex } = req.params;
    const module = await Module.findById(moduleId);
    if (!module) return res.status(404).json({ message: 'Module not found' });
    const courseId = module.courseId;
    let progress = await UserProgress.findOne({ userId, courseId, moduleId });
    if (!progress) {
      progress = new UserProgress({ userId, courseId, moduleId, lessonProgress: [] });
    }
    // Mark lesson as completed
    let lessonProg = progress.lessonProgress.find(lp => lp.lessonIndex === Number(lessonIndex));
    if (!lessonProg) {
      lessonProg = { lessonIndex: Number(lessonIndex), completed: true, completedAt: new Date() };
      progress.lessonProgress.push(lessonProg);
    } else {
      lessonProg.completed = true;
      lessonProg.completedAt = new Date();
    }
    await progress.save();
    // Check and mark module as completed if all lessons (and exam if present) are done
    await UserProgress.checkAndMarkModuleCompleted(userId, courseId, moduleId, module.lessons ? module.lessons.length : 0, !!module.exam || module.type === 'exam');
    // Return updated progress for the course
    const allProgress = await UserProgress.find({ userId, courseId });
    res.json({ moduleProgress: allProgress });
  } catch (err) {
    console.error('Error updating lesson progress:', err);
    res.status(500).json({ message: 'Server error while updating lesson progress' });
  }
});

// Get exam progress
router.get('/exam/:moduleId', auth, async (req, res) => {
  try {
    const { moduleId } = req.params;
    const { userId } = req.query;
    
    const progress = await UserProgress.findOne({ userId, moduleId });
    
    res.json({
      progress: progress || null,
      moduleId
    });
  } catch (err) {
    console.error('Error fetching exam progress:', err);
    res.status(500).json({ message: 'Server error while fetching exam progress' });
  }
});

// Submit exam
router.post('/exam/:moduleId', auth, async (req, res) => {
  try {
    const { userId, answers } = req.body;
    const { moduleId } = req.params;
    const module = await Module.findById(moduleId);
    if (!module) return res.status(404).json({ message: 'Module not found' });
    const courseId = module.courseId;
    let progress = await UserProgress.findOne({ userId, courseId, moduleId });
    if (!progress) {
      progress = new UserProgress({ userId, courseId, moduleId, lessonProgress: [] });
    }
      // Fetch module and questions
      const questions = module?.exam?.questions || module?.questions || [];
      let correctCount = 0;
      const grading = [];
      for (let i = 0; i < questions.length; i++) {
        let correct = questions[i].correctAnswer;
        let user = answers[i];
        // If either is array, compare as sets after normalizing
        if (Array.isArray(correct) || Array.isArray(user)) {
          const norm = arr => (Array.isArray(arr) ? arr : [arr])
            .map(x => String(x).replace(/<[^>]+>/g, '').trim().toLowerCase())
            .filter(x => x.length > 0)
            .sort();
          const correctArr = norm(correct);
          const userArr = norm(user);
          // Set equality: same length and every element matches
          const isCorrect = correctArr.length === userArr.length && correctArr.every((val, idx) => val === userArr[idx]);
          grading.push({ questionIndex: i, answer: answers[i], correct: isCorrect });
          if (isCorrect) correctCount++;
        } else {
          // Single answer: compare as string
          const correctStr = String(correct ?? '').replace(/<[^>]+>/g, '').trim().toLowerCase();
          const userStr = String(user ?? '').replace(/<[^>]+>/g, '').trim().toLowerCase();
          const isCorrect = userStr && correctStr && userStr === correctStr;
          grading.push({ questionIndex: i, answer: answers[i], correct: isCorrect });
          if (isCorrect) correctCount++;
        }
      }
      const score = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;
      const examPassed = score >= 70;
      progress.completed = examPassed;
      progress.score = score;
      progress.attempts += 1;
      progress.lastAttempted = new Date();
      progress.examResult = { 
        answers, 
        score, 
        completedAt: new Date(), 
        passed: examPassed,
        correctAnswers: correctCount,
        totalQuestions: questions.length,
        passingScore: 70
      };
      
      // If exam is passed, mark all lessons as completed to ensure module completion
      if (examPassed && module.lessons && module.lessons.length > 0) {
        // Mark all lessons as completed if not already
        for (let i = 0; i < module.lessons.length; i++) {
          const lessonExists = progress.lessonProgress.find(lp => lp.lessonIndex === i);
          if (!lessonExists) {
            progress.lessonProgress.push({
              lessonIndex: i,
              completed: true,
              completedAt: new Date()
            });
          } else if (!lessonExists.completed) {
            lessonExists.completed = true;
            lessonExists.completedAt = new Date();
          }
        }
      }
      
      // Save exam result and lesson progress
      await progress.save();
      
      // Check and mark module as completed if all lessons (and exam if present) are done
      await UserProgress.checkAndMarkModuleCompleted(userId, courseId, moduleId, module.lessons ? module.lessons.length : 0, !!module.exam || module.type === 'exam');
      
      // If exam is passed and score is high enough, award XP and cubes
      if (examPassed && score >= 70) {
        const course = await Course.findById(courseId);
        const user = await User.findById(userId);
        
        if (course && user) {
          // Award XP
          user.xp = (user.xp || 0) + (course.xp || 0);
          // Award cubes for completion
          const cubesEarned = Math.floor((course.xp || 0) / 10); // 1 cube per 10 XP
          
          if (cubesEarned > 0) {
            const oldCubes = user.cubes;
            user.cubes += cubesEarned;
            await user.save();
            
            // Record cube transaction
            const transaction = new CubeTransaction({
              userId,
              type: 'earn',
              amount: cubesEarned,
              balanceBefore: oldCubes,
              balanceAfter: user.cubes,
              description: `Completed ${course.title} - ${cubesEarned} cubes earned`,
              relatedItem: {
                type: 'course',
                itemId: courseId,
                itemName: course.title
              }
            });
            await transaction.save();
          } else {
            await user.save();
          }
        }
      }
      
      // Return updated progress for the course and user XP/cubes
      const allProgress = await UserProgress.find({ userId, courseId });
      const updatedUser = await User.findById(userId);
      res.json({ 
        progress: allProgress, 
        examResult: progress.examResult,
        xp: updatedUser.xp,
        cubes: updatedUser.cubes
      });
  } catch (err) {
    console.error('Error updating exam progress:', err);
    res.status(500).json({ message: 'Server error while updating exam progress' });
  }
});

// Get XP allocation
router.get('/user/:userId/xp-allocation', auth, async (req, res) => {
  try {
    const { userId } = req.params;
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Fetch all user progress
    const progressDocs = await UserProgress.find({ userId })
      .populate('courseId', 'title xp')
      .populate('moduleId', 'title');

    // Defensive: filter out progress docs with missing courseId or moduleId
    const validProgressDocs = progressDocs.filter(doc => doc.courseId && doc.moduleId);

    // Aggregate completed modules
    const moduleCompletions = validProgressDocs
      .filter(doc => doc.completed)
      .map(doc => ({
        moduleId: doc.moduleId._id,
        moduleTitle: doc.moduleId.title,
        xpEarned: doc.score >= 70 ? (doc.courseId.xp || 0) / (validProgressDocs.filter(d => d.courseId._id.toString() === doc.courseId._id.toString()).length || 1) : 0,
        completedAt: doc.updatedAt || doc.lastAttempted || doc.createdAt
      }));

    // Aggregate completed courses
    // A course is completed if all its modules are completed
    const courseMap = {};
    validProgressDocs.forEach(doc => {
      const cId = doc.courseId._id.toString();
      if (!courseMap[cId]) courseMap[cId] = { course: doc.courseId, completed: true, modules: [] };
      courseMap[cId].modules.push(doc);
      if (!doc.completed) courseMap[cId].completed = false;
    });
    const courseCompletions = Object.values(courseMap)
      .filter(c => c.completed)
      .map(c => {
        // Find latest completion date among modules
        const latest = c.modules.reduce((max, m) => m.updatedAt > max ? m.updatedAt : max, c.modules[0].updatedAt);
        return {
          courseId: c.course._id,
          courseTitle: c.course.title,
          xpAllocated: c.course.xp || 0,
          completedAt: latest
        };
      });

    // Ensure allocatedXp is up to date: sum of all completed course XP
    const allocatedXpShouldBe = courseCompletions.reduce((sum, c) => sum + (c.xpAllocated || 0), 0);
    if (user.allocatedXp !== allocatedXpShouldBe) {
      user.allocatedXp = allocatedXpShouldBe;
      await user.save();
    }

    // Calculate total XP earned (sum of all module completions XP)
    const totalXpEarned = moduleCompletions.reduce((sum, m) => sum + m.xpEarned, 0);
    const totalAllocatedXp = user.allocatedXp || 0;

    res.json({
      totalXpEarned,
      totalAllocatedXp,
      courseCompletions,
      moduleCompletions
    });
  } catch (err) {
    console.error('Error fetching XP allocation:', err);
    res.status(500).json({ message: 'Server error while fetching XP allocation' });
  }
});

// Get all module progress for a user in a course
router.get('/course/:courseId', auth, async (req, res) => {
  try {
    const { courseId } = req.params;
    const userId = req.query.userId || req.user?._id;
    if (!userId) {
      return res.status(400).json({ message: 'User ID is required' });
    }
    // Find all progress docs for this user and course
    const progressDocs = await UserProgress.find({ userId, courseId }).populate('moduleId', 'title type order');
    // Compose a single object with moduleProgress array
    const moduleProgress = progressDocs.map(doc => ({
      moduleId: doc.moduleId,
      completed: doc.completed,
      completedAt: doc.completedAt,
      lessonProgress: doc.lessonProgress || [],
      examResult: doc.examData || undefined
    }));
    // Compose overall progress (simple example: percent of modules completed)
    const overallProgress = moduleProgress.length > 0 ? Math.round((moduleProgress.filter(mp => mp.completed).length / moduleProgress.length) * 100) : 0;
    // Compose response object
    const response = {
      userId,
      courseId,
      moduleProgress,
      overallProgress,
      // Add more fields as needed
    };
    res.json(response);
  } catch (err) {
    console.error('Error fetching course progress:', err);
    res.status(500).json({ message: 'Server error while fetching course progress' });
  }
});

// Get overall course progress for a user and course
router.get('/course/:courseId/user/:userId/overall', async (req, res) => {
  try {
    const { courseId, userId } = req.params;
    // Get all modules for the course
    const modules = await Module.find({ courseId }).sort({ order: 1 });
    // Get all progress for this user and course
    const progressDocs = await UserProgress.find({ userId, courseId });
    // Build module progress array
    const moduleProgress = modules.map((mod, idx) => {
      const progress = progressDocs.find(p => p.moduleId.toString() === mod._id.toString());
      return {
        moduleId: mod._id,
        completed: progress?.completed || false,
        lessonProgress: progress?.lessonProgress || [],
        examResult: progress?.examResult || null,
        order: mod.order,
        type: mod.type,
        lessons: mod.lessons ? mod.lessons.length : 0
      };
    });
    // Calculate overall progress
    const totalModules = modules.length;
    const completedModules = moduleProgress.filter(mp => mp.completed).length;
    let overallProgress = 0;
    if (totalModules > 0) {
      overallProgress = Math.round((completedModules / totalModules) * 100);
    }
    // Find current module/lesson (first incomplete)
    let currentModule = 0;
    let currentLesson = 0;
    for (let i = 0; i < moduleProgress.length; i++) {
      if (!moduleProgress[i].completed) {
        currentModule = i;
        // Find first incomplete lesson
        if (modules[i].lessons && modules[i].lessons.length > 0) {
          for (let j = 0; j < modules[i].lessons.length; j++) {
            const lessonDone = moduleProgress[i].lessonProgress?.find(lp => lp.lessonIndex === j)?.completed;
            if (!lessonDone) {
              currentLesson = j;
              break;
            }
          }
        }
        break;
      }
    }
    res.json({
      moduleProgress,
      overallProgress,
      currentModule,
      currentLesson
    });
  } catch (err) {
    console.error('Error fetching overall course progress:', err);
    res.status(500).json({ message: 'Server error while fetching overall course progress' });
  }
});

// Get all user progress for a course (for analytics)
router.get('/course/:courseId/all', async (req, res) => {
  try {
    const { courseId } = req.params;
    const progresses = await UserProgress.find({ courseId });
    res.json(progresses);
  } catch (err) {
    res.status(500).json({ message: 'Server error while fetching user progress for course' });
    }  
 } ) ;  
  
 m o d u l e . e x p o r t s   =   r o u t e r ;  
 