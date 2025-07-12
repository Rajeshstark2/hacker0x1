const express = require('express');
const User = require('../models/User');
const Course = require('../models/Course');
const UserProgress = require('../models/UserProgress');
const Certificate = require('../models/Certificate');
const Module = require('../models/Module');
const router = express.Router();
const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
const path = require('path');
const fs = require('fs');
const fetch = require('node-fetch');

// Generate certificate for course completion
router.post('/generate', async (req, res) => {
  try {
    const { userId, courseId } = req.body;
    
    if (!userId || !courseId) {
      return res.status(400).json({ message: 'Missing required fields' });
    }
    
    // Check if user has completed the course
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    
    const totalModules = await Module.countDocuments({ courseId });
    const completedModules = await UserProgress.countDocuments({
      userId,
      courseId,
      completed: true
    });
    
    if (completedModules < totalModules) {
      return res.status(400).json({ 
        message: 'Course not completed. Please complete all modules to generate certificate.' 
      });
    }
    
    // Check if certificate already exists
    const existingCertificate = await Certificate.findOne({ userId, courseId });
    if (existingCertificate) {
      return res.status(400).json({ message: 'Certificate already exists for this course' });
    }
    
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Generate certificate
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
    
    res.status(201).json({ 
      message: 'Certificate generated successfully', 
      certificate 
    });
  } catch (err) {
    console.error('Error generating certificate:', err);
    res.status(500).json({ message: 'Server error while generating certificate' });
  }
});

// Get user's certificates
router.get('/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 10 } = req.query;
    
    const certificates = await Certificate.find({ userId })
      .populate('courseId', 'title instructor thumbnail')
      .sort({ issuedDate: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));
    
    const total = await Certificate.countDocuments({ userId });
    
    res.json({
      certificates,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (err) {
    console.error('Error fetching user certificates:', err);
    res.status(500).json({ message: 'Server error while fetching user certificates' });
  }
});

// Get certificate by ID
router.get('/:id', async (req, res) => {
  try {
    const certificate = await Certificate.findById(req.params.id)
      .populate('userId', 'name username')
      .populate('courseId', 'title instructor description');
    
    if (!certificate) {
      return res.status(404).json({ message: 'Certificate not found' });
    }
    
    res.json(certificate);
  } catch (err) {
    console.error('Error fetching certificate:', err);
    res.status(500).json({ message: 'Server error while fetching certificate' });
  }
});

// Verify certificate
router.get('/verify/:certificateNumber', async (req, res) => {
  try {
    const { certificateNumber } = req.params;
    
    const certificate = await Certificate.findOne({ certificateNumber })
      .populate('userId', 'name username')
      .populate('courseId', 'title instructor');
    
    if (!certificate) {
      return res.status(404).json({ message: 'Certificate not found' });
    }
    
    res.json({
      isValid: true,
      certificate
    });
  } catch (err) {
    console.error('Error verifying certificate:', err);
    res.status(500).json({ message: 'Server error while verifying certificate' });
  }
});

// Get all certificates (admin only)
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 20, courseId, userId } = req.query;
    
    let query = {};
    if (courseId) query.courseId = courseId;
    if (userId) query.userId = userId;
    
    const certificates = await Certificate.find(query)
      .populate('userId', 'name username')
      .populate('courseId', 'title instructor')
      .sort({ issuedDate: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));
    
    const total = await Certificate.countDocuments(query);
    
    res.json({
      certificates,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (err) {
    console.error('Error fetching certificates:', err);
    res.status(500).json({ message: 'Server error while fetching certificates' });
  }
});

// Get certificate statistics
router.get('/stats/overview', async (req, res) => {
  try {
    const totalCertificates = await Certificate.countDocuments();
    
    const certificatesThisMonth = await Certificate.countDocuments({
      issuedDate: { $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) }
    });
    
    const certificatesThisWeek = await Certificate.countDocuments({
      issuedDate: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
    });
    
    const topCourses = await Certificate.aggregate([
      { $group: { _id: '$courseId', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
      { $lookup: { from: 'courses', localField: '_id', foreignField: '_id', as: 'course' } },
      { $unwind: '$course' }
    ]);
    
    res.json({
      totalCertificates,
      certificatesThisMonth,
      certificatesThisWeek,
      topCourses
    });
  } catch (err) {
    console.error('Error fetching certificate stats:', err);
    res.status(500).json({ message: 'Server error while fetching certificate stats' });
  }
});

// Delete certificate (admin only)
router.delete('/:id', async (req, res) => {
  try {
    const certificate = await Certificate.findByIdAndDelete(req.params.id);
    if (!certificate) {
      return res.status(404).json({ message: 'Certificate not found' });
    }
    
    res.json({ message: 'Certificate deleted successfully' });
  } catch (err) {
    console.error('Error deleting certificate:', err);
    res.status(500).json({ message: 'Server error while deleting certificate' });
  }
});

// Generate and download filled certificate PDF
router.get('/download/:userId/:courseId', async (req, res) => {
  try {
    const { userId, courseId } = req.params;
    // Check if user has completed the course
    const course = await Course.findById(courseId);
    if (!course || !course.certificate?.enabled) {
      return res.status(404).json({ message: 'Course or certificate not found' });
    }
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    // Check completion (reuse logic from /generate)
    const totalModules = await Module.countDocuments({ courseId });
    const completedModules = await UserProgress.countDocuments({ userId, courseId, completed: true });
    if (completedModules < totalModules) {
      return res.status(400).json({ message: 'Course not completed. Please complete all modules.' });
    }
    let pdfBytes;
    if (course.certificate?.driveUrl) {
      // Convert Google Drive share link to direct download link if needed
      let driveUrl = course.certificate.driveUrl;
      if (driveUrl.includes('drive.google.com')) {
        const match = driveUrl.match(/\/d\/([\w-]+)/);
        if (match) {
          driveUrl = `https://drive.google.com/uc?export=download&id=${match[1]}`;
        }
      }
      const response = await fetch(driveUrl);
      if (!response.ok) return res.status(404).json({ message: 'Failed to download template from Google Drive' });
      pdfBytes = Buffer.from(await response.arrayBuffer());
    } else if (course.certificate?.templatePath) {
      const absTemplatePath = path.join(__dirname, '../../', course.certificate.templatePath);
      if (!fs.existsSync(absTemplatePath)) {
        return res.status(404).json({ message: 'Template file missing' });
      }
      pdfBytes = fs.readFileSync(absTemplatePath);
    } else {
      return res.status(404).json({ message: 'No certificate template found' });
    }
    // Load and fill PDF
    const pdfDoc = await PDFDocument.load(pdfBytes);
    const page = pdfDoc.getPages()[0];
    const { width, height } = page.getSize();
    const name = user.name || user.username || 'User';
    const date = new Date().toLocaleDateString();
    const courseTitle = course.title;
    // Find certificate record for certificateNumber
    const certificate = await Certificate.findOne({ userId, courseId });
    const certificateId = certificate ? certificate.certificateNumber : '';

    // Helper: Replace placeholders in all text items on the page
    // pdf-lib does not support direct text replacement, so we overlay text on top of placeholders
    // We'll search for the placeholders visually and draw the replacement text at those positions
    // For now, we use fixed positions for each placeholder
    // You can adjust these positions to match your template
    const placeholderMap = [
      { key: '{name}', value: name, x: 150, y: height - 200, size: 32, font: await pdfDoc.embedFont(StandardFonts.HelveticaBold), color: rgb(0, 0.5, 0) },
      { key: '{date}', value: date, x: 150, y: height - 250, size: 20, font: await pdfDoc.embedFont(StandardFonts.Helvetica), color: rgb(0, 0.5, 0.5) },
      { key: '{course}', value: courseTitle, x: 150, y: height - 300, size: 24, font: await pdfDoc.embedFont(StandardFonts.Helvetica), color: rgb(0.2, 0.2, 0.2) },
      { key: '{certificateId}', value: certificateId, x: 150, y: height - 350, size: 18, font: await pdfDoc.embedFont(StandardFonts.Helvetica), color: rgb(0.3, 0.3, 0.3) }
    ];
    for (const item of placeholderMap) {
      page.drawText(item.value, { x: item.x, y: item.y, size: item.size, font: item.font, color: item.color });
    }
    // Stream PDF
    const filledPdf = await pdfDoc.save();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="certificate-${userId}-${courseId}.pdf"`);
    res.send(filledPdf);
  } catch (err) {
    console.error('Error generating certificate PDF:', err);
    res.status(500).json({ message: 'Server error while generating certificate PDF' });
  }
});

// Certificate analytics for a specific course
router.get('/analytics/:courseId', async (req, res) => {
  try {
    const { courseId } = req.params;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(today.getFullYear(), today.getMonth(), 1);

    // Total certificates for this course
    const total = await Certificate.countDocuments({ courseId });
    // Certificates issued today
    const todayCount = await Certificate.countDocuments({ courseId, issuedDate: { $gte: today } });
    // Certificates issued this week
    const weekCount = await Certificate.countDocuments({ courseId, issuedDate: { $gte: weekAgo } });
    // Certificates issued this month
    const monthCount = await Certificate.countDocuments({ courseId, issuedDate: { $gte: monthAgo } });
    // List of users who received certificates for this course
    const users = await Certificate.find({ courseId })
      .populate('userId', 'name username email')
      .sort({ issuedDate: -1 })
      .limit(100);

    res.json({
      total,
      today: todayCount,
      thisWeek: weekCount,
      thisMonth: monthCount,
      users: users.map(cert => ({
        userId: cert.userId?._id,
        name: cert.userId?.name,
        username: cert.userId?.username,
        email: cert.userId?.email,
        issuedDate: cert.issuedDate,
        certificateId: cert.certificateNumber
      }))
    });
  } catch (err) {
    console.error('Error fetching certificate analytics:', err);
    res.status(500).json({ message: 'Server error while fetching certificate analytics' });
  }
});

module.exports = router; 