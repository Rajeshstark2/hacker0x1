const express = require('express');
const router = express.Router();
const Game = require('../models/Game');
const GameSubmission = require('../models/GameSubmission');
const UserGameProgress = require('../models/UserGameProgress');
const User = require('../models/User');
const auth = require('../middleware/auth');
const adminAuth = require('../middleware/adminAuth');

// Debug route to check all games
router.get('/debug/all', async (req, res) => {
  try {
    const games = await Game.find({}).lean();
    res.json({ count: games.length, games });
  } catch (error) {
    console.error('Error fetching all games:', error);
    res.status(500).json({ error: 'Failed to fetch games' });
  }
});

// Get all active games (public)
router.get('/', async (req, res) => {
  try {
    const { difficulty, category, search } = req.query;
    
    let query = { isActive: true };
    
    if (difficulty) {
      query.difficulty = difficulty;
    }
    
    if (category) {
      query.category = category;
    }
    
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } }
      ];
    }
    
    const games = await Game.find(query)
      .select('-flag -hint') // Don't expose sensitive data
        .sort({ createdAt: -1 })
      .lean();
    
    
    res.json(games);
  } catch (error) {
    console.error('Error fetching games:', error);
    res.status(500).json({ error: 'Failed to fetch games' });
  }
});

// Get game by slug (public)
router.get('/:slug', async (req, res) => {
  try {
    const { slug } = req.params;
    console.log('Looking for game with slug:', slug);
    
    const game = await Game.findOne({ slug, isActive: true })
      .select('-flag -hint'); // Don't expose sensitive data
    
    console.log('Found game:', game ? game.title : 'Not found');
    
    if (!game) {
      return res.status(404).json({ error: 'Game not found' });
    }
    
    res.json(game);
  } catch (error) {
    console.error('Error fetching game:', error);
    res.status(500).json({ error: 'Failed to fetch game' });
  }
});

// Submit flag (authenticated)
router.post('/submit-flag', auth, async (req, res) => {
  try {
    const { gameId, flag } = req.body;
    const userId = req.user.id;
    
    if (!gameId || !flag) {
      return res.status(400).json({ error: 'Game ID and flag are required' });
    }
    
    // Find the game
    const game = await Game.findById(gameId);
    if (!game || !game.isActive) {
      return res.status(404).json({ error: 'Game not found' });
    }
    
    // Check if user already completed this game
    const existingProgress = await UserGameProgress.findOne({ userId, gameId });
    if (existingProgress && existingProgress.isCompleted) {
      return res.status(400).json({ error: 'Game already completed' });
    }
    
    // Check if flag is correct
    const isCorrect = game.flag.toLowerCase().trim() === flag.toLowerCase().trim();
    
    // Create submission record
    const submission = new GameSubmission({
      userId,
      gameId,
      submittedFlag: flag,
      isCorrect,
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });
    
    // Get or create user progress
    let userProgress = await UserGameProgress.findOne({ userId, gameId });
    if (!userProgress) {
      userProgress = new UserGameProgress({
        userId,
        gameId,
        firstAttemptAt: new Date()
      });
    }
    
    userProgress.attempts += 1;
    userProgress.lastAttemptAt = new Date();
    
    if (isCorrect) {
      // Mark as completed
      userProgress.isCompleted = true;
      userProgress.completedAt = new Date();
      userProgress.cubesEarned = game.rewardCubes;
      userProgress.xpEarned = game.rewardXP;
      
      // Update game stats
      game.stats.totalCompletions += 1;
      await game.save();
      
      // Update user's cube balance and XP
      const user = await User.findById(userId);
      if (user) {
        user.cubes = (user.cubes || 0) + game.rewardCubes;
        user.xp = (user.xp || 0) + game.rewardXP;
        await user.save();
      }
    }
    
    // Update game stats
    game.stats.totalAttempts += 1;
    await game.save();
    
    // Save submission and progress
    await submission.save();
    await userProgress.save();
    
    if (isCorrect) {
      res.json({
        success: true,
        message: 'Correct flag! Challenge completed!',
        rewardCubes: game.rewardCubes,
        rewardXP: game.rewardXP
      });
    } else {
      res.json({
        success: false,
        message: 'Incorrect flag. Try again!',
        hint: game.hint // Provide hint on wrong attempts
      });
    }
    
  } catch (error) {
    console.error('Error submitting flag:', error);
    res.status(500).json({ error: 'Failed to submit flag' });
  }
});

// Get user's game progress (authenticated)
router.get('/progress/:gameId', auth, async (req, res) => {
  try {
    const { gameId } = req.params;
    const userId = req.user.id;
    
    const progress = await UserGameProgress.findOne({ userId, gameId });
    
    if (!progress) {
      return res.json({
        isCompleted: false,
        attempts: 0,
        timeSpent: 0
      });
    }
    
    res.json(progress);
  } catch (error) {
    console.error('Error fetching game progress:', error);
    res.status(500).json({ error: 'Failed to fetch progress' });
  }
});

// Get user's completed games (authenticated)
router.get('/user/completed', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    
    const completedGames = await UserGameProgress.find({ 
      userId, 
      isCompleted: true 
    }).populate('gameId');
    
    res.json(completedGames);
  } catch (error) {
    console.error('Error fetching completed games:', error);
    res.status(500).json({ error: 'Failed to fetch completed games' });
  }
});

// Admin routes
// Get all games (admin)
router.get('/admin/all', adminAuth, async (req, res) => {
  try {
    const games = await Game.find().sort({ createdAt: -1 });
    res.json(games);
  } catch (error) {
    console.error('Error fetching all games:', error);
    res.status(500).json({ error: 'Failed to fetch games' });
  }
});

// Create new game (admin)
router.post('/admin/create', adminAuth, async (req, res) => {
  try {
    const {
      title,
      slug,
      description,
      difficulty,
      category,
      rewardCubes,
      rewardXP,
      flag,
      hint,
      timeLimit,
      tags,
      htmlFile
    } = req.body;
    
    // Check if slug already exists
    const existingGame = await Game.findOne({ slug });
    if (existingGame) {
      return res.status(400).json({ error: 'Game with this slug already exists' });
    }
    
    const game = new Game({
      title,
      slug,
      description,
      difficulty,
      category,
      rewardCubes,
      rewardXP,
      flag,
      hint,
      timeLimit,
      tags,
      htmlFile,
      createdBy: req.user.id
    });
    
    await game.save();
    res.status(201).json(game);
  } catch (error) {
    console.error('Error creating game:', error);
    res.status(500).json({ error: 'Failed to create game' });
  }
});

// Update game (admin)
router.put('/admin/:id', adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    
    const game = await Game.findByIdAndUpdate(id, updateData, { new: true });
    if (!game) {
      return res.status(404).json({ error: 'Game not found' });
    }
    
    res.json(game);
  } catch (error) {
    console.error('Error updating game:', error);
    res.status(500).json({ error: 'Failed to update game' });
  }
});

// Delete game (admin)
router.delete('/admin/:id', adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    
    const game = await Game.findByIdAndDelete(id);
    if (!game) {
      return res.status(404).json({ error: 'Game not found' });
    }
    
    // Also delete related submissions and progress
    await GameSubmission.deleteMany({ gameId: id });
    await UserGameProgress.deleteMany({ gameId: id });
    
    res.json({ message: 'Game deleted successfully' });
  } catch (error) {
    console.error('Error deleting game:', error);
    res.status(500).json({ error: 'Failed to delete game' });
  }
});

// Get game submissions (admin)
router.get('/admin/:id/submissions', adminAuth, async (req, res) => {
  try {
    const { id } = req.params;
    
    const submissions = await GameSubmission.find({ gameId: id })
      .populate('userId', 'name username email')
      .sort({ createdAt: -1 });
    
    res.json(submissions);
  } catch (error) {
    console.error('Error fetching submissions:', error);
    res.status(500).json({ error: 'Failed to fetch submissions' });
  }
});

module.exports = router; 
