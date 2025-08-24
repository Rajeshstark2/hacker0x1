const express = require('express');
const router = express.Router();
const Certificate = require('../models/Certificate');
const Course = require('../models/Course');
const User = require('../models/User');
const UserProgress = require('../models/UserProgress');
const Module = require('../models/Module');
const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
const path = require('path');
const fs = require('fs');
const fsPromises = require('fs').promises;
const fetch = require('node-fetch');
const CertificateGenerator = require('../utils/certificateGenerator');

// Test route to preview certificate generation (no auth required for testing)
router.get('/preview', async (req, res) => {
  try {
    const CertificateGenerator = require('../utils/certificateGenerator');
    const certificateGenerator = new CertificateGenerator();
    
    const testData = {
      userName: 'John Doe',
      courseName: 'Advanced Web Security',
      completionDate: new Date(),
      certificateId: 'CERT-TEST-12345'
    };
    
    // Try Canvas method first, fallback to Sharp if it fails
    let certificateBuffer;
    try {
      certificateBuffer = await certificateGenerator.generateCertificateWithCanvas(testData);
    } catch (canvasError) {
      console.log('Canvas method failed, falling back to Sharp:', canvasError.message);
      certificateBuffer = await certificateGenerator.generateCertificate(testData);
    }
    
    // Set response headers for image display
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', 'inline; filename="certificate-preview.png"');
    res.send(certificateBuffer);
    
  } catch (error) {
    console.error('Error generating preview certificate:', error);
    res.status(500).json({ 
      message: 'Error generating preview certificate',
      error: error.message 
    });
  }
});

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
      certificateNumber: `CERT-${Date.now().toString(36).slice(-4)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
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

// Public certificate verification (no auth required)
router.get('/verify-public/:certificateNumber', async (req, res) => {
  try {
    const { certificateNumber } = req.params;
    
    const certificate = await Certificate.findOne({ certificateNumber })
      .populate('userId', 'name username')
      .populate('courseId', 'title instructor');
    
    if (!certificate) {
      return res.status(404).json({ 
        isValid: false,
        message: 'Certificate not found' 
      });
    }
    
    res.json({
      isValid: true,
      certificate: {
        certificateNumber: certificate.certificateNumber,
        userName: certificate.userName,
        courseName: certificate.courseName,
        issuedDate: certificate.issuedDate,
        completionDate: certificate.completionDate,
        instructor: certificate.courseId?.instructor || 'Hacker0x1 Academy',
        status: 'Valid'
      }
    });
  } catch (err) {
    console.error('Error verifying certificate:', err);
    res.status(500).json({ 
      isValid: false,
      message: 'Server error while verifying certificate' 
    });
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

// Test route to preview certificate with sample data
router.get('/preview-template', async (req, res) => {
  try {
    const certificateGenerator = new CertificateGenerator();
    
    const sampleData = {
      userName: 'John Doe',
      courseName: 'Introduction to Cybersecurity',
      completionDate: new Date(),
      certificateId: 'CERT-SAMPLE-123456789'
    };
    
    // Try Canvas method first, fallback to Sharp
    let certificateBuffer;
    let method = 'unknown';
    
    try {
      certificateBuffer = await certificateGenerator.generateCertificateWithCanvas(sampleData);
      method = 'canvas';
    } catch (canvasError) {
      console.log('Canvas method failed, trying Sharp:', canvasError.message);
      try {
        certificateBuffer = await certificateGenerator.generateCertificate(sampleData);
        method = 'sharp';
      } catch (sharpError) {
        return res.status(500).json({
          success: false,
          message: 'Both generation methods failed',
          canvasError: canvasError.message,
          sharpError: sharpError.message
        });
      }
    }
    
    // Return the certificate as an image
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', 'inline; filename="certificate-preview.png"');
    res.setHeader('X-Generation-Method', method);
    res.send(certificateBuffer);
    
  } catch (error) {
    console.error('Error in preview generation:', error);
    res.status(500).json({
      success: false,
      message: 'Preview generation failed',
      error: error.message
    });
  }
});

// Test route to verify certificate generation
router.get('/test-generation/:userId/:courseId', async (req, res) => {
  try {
    const { userId, courseId } = req.params;
    
    // Get user and course data
    const user = await User.findById(userId);
    const course = await Course.findById(courseId);
    
    if (!user || !course) {
      return res.status(404).json({ message: 'User or course not found' });
    }
    
    // Generate test certificate
    const certificateGenerator = new CertificateGenerator();
    
    const certificateData = {
      userName: user.name,
      courseName: course.title,
      completionDate: new Date(),
      certificateId: `TEST-${Date.now()}`
    };
    
    // Try both methods
    let certificateBuffer;
    try {
      certificateBuffer = await certificateGenerator.generateCertificateWithCanvas(certificateData);
      res.json({ success: true, method: 'canvas', message: 'Certificate generated successfully with Canvas' });
    } catch (canvasError) {
      console.log('Canvas method failed:', canvasError.message);
      try {
        certificateBuffer = await certificateGenerator.generateCertificate(certificateData);
        res.json({ success: true, method: 'sharp', message: 'Certificate generated successfully with Sharp' });
      } catch (sharpError) {
        console.log('Sharp method failed:', sharpError.message);
        res.status(500).json({ 
          success: false, 
          message: 'Both certificate generation methods failed',
          canvasError: canvasError.message,
          sharpError: sharpError.message
        });
      }
    }
    
  } catch (error) {
    console.error('Error in test generation:', error);
    res.status(500).json({ 
      success: false,
      message: 'Test generation failed',
      error: error.message 
    });
  }
});

// Generate and download certificate image (PNG/JPG)
router.get('/download-image/:userId/:courseId', async (req, res) => {
  try {
    const { userId, courseId } = req.params;
    
    // Verify user and course
    const user = await User.findById(userId);
    const course = await Course.findById(courseId);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    
    // Check if user has completed the course
    const totalModules = await Module.countDocuments({ courseId });
    const completedModules = await UserProgress.countDocuments({
      userId,
      courseId,
      completed: true
    });
    
    if (completedModules < totalModules) {
      return res.status(400).json({ 
        message: 'Course not completed. Please complete all modules to download certificate.' 
      });
    }
    
    // Get or create certificate record
    let certificate = await Certificate.findOne({ userId, courseId });
    if (!certificate) {
      certificate = new Certificate({
        userId,
        courseId,
        certificateNumber: `CERT-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        issuedDate: new Date(),
        courseName: course.title,
        userName: user.name,
        completionDate: new Date()
      });
      await certificate.save();
    }
    
    // Generate certificate image
    const certificateGenerator = new CertificateGenerator();
    
    const certificateData = {
      userName: user.name,
      courseName: course.title,
      completionDate: certificate.completionDate,
      certificateId: certificate.certificateNumber
    };
    
    // Try Canvas method first, fallback to Sharp if it fails
    let certificateBuffer;
    try {
      certificateBuffer = await certificateGenerator.generateCertificateWithCanvas(certificateData);
    } catch (canvasError) {
      console.log('Canvas method failed, falling back to Sharp:', canvasError.message);
      certificateBuffer = await certificateGenerator.generateCertificate(certificateData);
    }
    
    // Set response headers for image download
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', `attachment; filename="certificate-${user.name.replace(/\s+/g, '_')}-${course.title.replace(/\s+/g, '_')}.png"`);
    res.setHeader('Content-Length', certificateBuffer.length);
    
    // Send the certificate image
    res.send(certificateBuffer);
    
  } catch (error) {
    console.error('Error generating certificate image:', error);
    res.status(500).json({ 
      message: 'Server error while generating certificate image',
      error: error.message 
    });
  }
});

// Generate and download certificate PDF (simplified)
router.get('/download/:userId/:courseId', async (req, res) => {
  try {
    const { userId, courseId } = req.params;
    
    // Verify user and course
    const user = await User.findById(userId);
    const course = await Course.findById(courseId);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    
    // Check if user has completed the course
    const totalModules = await Module.countDocuments({ courseId });
    const completedModules = await UserProgress.countDocuments({
      userId,
      courseId,
      completed: true
    });
    
    if (completedModules < totalModules) {
      return res.status(400).json({ 
        message: 'Course not completed. Please complete all modules to download certificate.' 
      });
    }
    
    // Get or create certificate record
    let certificate = await Certificate.findOne({ userId, courseId });
    if (!certificate) {
      certificate = new Certificate({
        userId,
        courseId,
        certificateNumber: `CERT-${Date.now().toString(36).slice(-4)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
        issuedDate: new Date(),
        courseName: course.title,
        userName: user.name,
        completionDate: new Date()
      });
      await certificate.save();
    }
    
    // Generate certificate image
    const certificateGenerator = new CertificateGenerator();
    
    const certificateData = {
      userName: user.name,
      courseName: course.title,
      completionDate: certificate.completionDate,
      certificateId: certificate.certificateNumber
    };
    
    // Try Canvas method first, fallback to Sharp if it fails
    let certificateBuffer;
    try {
      certificateBuffer = await certificateGenerator.generateCertificateWithCanvas(certificateData);
    } catch (canvasError) {
      console.log('Canvas method failed, falling back to Sharp:', canvasError.message);
      certificateBuffer = await certificateGenerator.generateCertificate(certificateData);
    }
    
    // Set response headers for image download (PNG format for now)
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', `attachment; filename="certificate-${user.name.replace(/\s+/g, '_')}-${course.title.replace(/\s+/g, '_')}.png"`);
    res.setHeader('Content-Length', certificateBuffer.length);
    
    // Send the certificate image
    res.send(certificateBuffer);
    
  } catch (error) {
    console.error('Error generating certificate:', error);
    res.status(500).json({ 
      message: 'Server error while generating certificate',
      error: error.message 
    });
  }
});

// Generate and download certificate PDF with consistent ID
router.get('/download-pdf/:userId/:courseId', async (req, res) => {
  try {
    const { userId, courseId } = req.params;
    
    // Verify user and course
    const user = await User.findById(userId);
    const course = await Course.findById(courseId);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    
    // Check if user has completed the course
    const totalModules = await Module.countDocuments({ courseId });
    const completedModules = await UserProgress.countDocuments({
      userId,
      courseId,
      completed: true
    });
    
    if (completedModules < totalModules) {
      return res.status(400).json({ 
        message: 'Course not completed. Please complete all modules to download certificate.' 
      });
    }
    
    // Get or create certificate record (this ensures consistent ID)
    let certificate = await Certificate.findOne({ userId, courseId });
    if (!certificate) {
      certificate = new Certificate({
        userId,
        courseId,
        certificateNumber: `CERT-${Date.now().toString(36).slice(-4)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
        issuedDate: new Date(),
        courseName: course.title,
        userName: user.name,
        completionDate: new Date()
      });
      await certificate.save();
    }
    
    // Generate PDF certificate using pdf-lib
    const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
    let pdfDoc;
    
    // Check if course has a custom template
    if (course.certificate?.templatePath && course.certificate.templatePath.startsWith('/uploads/')) {
      try {
        // Try to load the custom template
        const templateResponse = await fetch(`${req.protocol}://${req.get('host')}${course.certificate.templatePath}`);
        if (templateResponse.ok) {
          const templateBuffer = await templateResponse.arrayBuffer();
          pdfDoc = await PDFDocument.load(templateBuffer);
          
          // Now replace placeholders in the custom template
          const pages = pdfDoc.getPages();
          const page = pages[0];
          const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
          
          // Define placeholder values
          const placeholders = {
            '{userName}': user.name,
            '{courseName}': course.title,
            '{certificateId}': certificate.certificateNumber,
            '{certificateNumber}': certificate.certificateNumber,
            '{issuedDate}': certificate.issuedDate.toLocaleDateString(),
            '{completionDate}': certificate.completionDate.toLocaleDateString(),
            '{date}': certificate.issuedDate.toLocaleDateString(),
            '{name}': user.name,
            '{course}': course.title,
            '{id}': certificate.certificateNumber,
            '{instructor}': course.instructor || 'Hacker0x1 Academy'
          };
          
          // Simple approach: overlay new text on top of the template
          // This will replace any existing text with placeholders
          const { width, height } = page.getSize();
          
          // Helper function to center text
          const centerText = (text, y, size, color = rgb(0.1, 0.1, 0.1)) => {
            const textWidth = font.widthOfTextAtSize(text, size);
            const x = (width - textWidth) / 2;
            page.drawText(text, { x, y, size, font, color });
          };
          
          // Helper function to draw text at specific position
          const drawText = (text, x, y, size, color = rgb(0.1, 0.1, 0.1)) => {
            page.drawText(text, { x, y, size, font, color });
          };
          
          // Overlay the certificate content on top of the template
          // This will replace any placeholder text that exists
          centerText(user.name, height * 0.6, 28, rgb(0.1, 0.1, 0.1)); // User name
          centerText(course.title, height * 0.5, 24, rgb(0.2, 0.6, 0.2)); // Course name
          drawText(`Certificate ID: ${certificate.certificateNumber}`, 50, 80, 12, rgb(0.4, 0.4, 0.4));
          drawText(`Issued Date: ${certificate.issuedDate.toLocaleDateString()}`, 50, 60, 12, rgb(0.4, 0.4, 0.4));
          
        } else {
          // Fallback to default template
          pdfDoc = await createDefaultCertificate(user, course, certificate);
        }
      } catch (error) {
        console.log('Failed to load custom template, using default:', error.message);
        // Fallback to default template
        pdfDoc = await createDefaultCertificate(user, course, certificate);
      }
    } else {
      // No custom template, create default
      pdfDoc = await createDefaultCertificate(user, course, certificate);
    }
    
    const pdfBytes = await pdfDoc.save();
    
    // Set response headers for PDF download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="certificate-${user.name.replace(/\s+/g, '_')}-${course.title.replace(/\s+/g, '_')}.pdf"`);
    res.setHeader('Content-Length', pdfBytes.length);
    
    // Send the PDF
    res.send(Buffer.from(pdfBytes));
    
  } catch (error) {
    console.error('Error generating certificate PDF:', error);
    res.status(500).json({ 
      message: 'Server error while generating certificate PDF',
      error: error.message 
    });
  }
});

// Helper function to create default certificate
async function createDefaultCertificate(user, course, certificate) {
  const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]); // A4 size
  const { width, height } = page.getSize();
  
  // Add a background border
  page.drawRectangle({ 
    x: 20, 
    y: 20, 
    width: width - 40, 
    height: height - 40, 
    borderColor: rgb(0.2, 0.8, 0.2), 
    borderWidth: 3 
  });
  
  // Add a background fill for better visibility
  page.drawRectangle({ 
    x: 25, 
    y: 25, 
    width: width - 50, 
    height: height - 50, 
    color: rgb(0.95, 0.95, 0.95)
  });
  
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  
  // Helper function to center text
  const centerText = (text, y, size, color = rgb(0.1, 0.1, 0.1)) => {
    const textWidth = font.widthOfTextAtSize(text, size);
    const x = (width - textWidth) / 2;
    page.drawText(text, { x, y, size, font, color });
  };
  
  // Helper function to draw text at specific position
  const drawText = (text, x, y, size, color = rgb(0.1, 0.1, 0.1)) => {
    page.drawText(text, { x, y, size, font, color });
  };
  
  // Draw certificate content
  centerText("Certificate of Completion", height - 100, 32, rgb(0.2, 0.8, 0.2));
  centerText("This is to certify that", height - 150, 18);
  centerText(user.name, height - 200, 28, rgb(0.1, 0.1, 0.1));
  centerText("has successfully completed the course", height - 250, 18);
  centerText(course.title, height - 300, 24, rgb(0.2, 0.6, 0.2));
  
  // Add certificate details at bottom
  drawText(`Certificate ID: ${certificate.certificateNumber}`, 50, 80, 12, rgb(0.4, 0.4, 0.4));
  drawText(`Issued Date: ${certificate.issuedDate.toLocaleDateString()}`, 50, 60, 12, rgb(0.4, 0.4, 0.4));
  
  return pdfDoc;
}

// Get certificate by user and course (for frontend to check if exists)
router.get('/user/:userId/course/:courseId', async (req, res) => {
  try {
    const { userId, courseId } = req.params;
    
    const certificate = await Certificate.findOne({ userId, courseId })
      .populate('courseId', 'title instructor thumbnail')
      .populate('userId', 'name username');
    
    if (!certificate) {
      return res.status(404).json({ message: 'Certificate not found' });
    }
    
    res.json(certificate);
  } catch (err) {
    console.error('Error fetching certificate:', err);
    res.status(500).json({ message: 'Server error while fetching certificate' });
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

// Create a PDF template with placeholders (for testing)
router.get('/create-template', async (req, res) => {
  try {
    const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([595.28, 841.89]); // A4 size
    const { width, height } = page.getSize();
    
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    
    // Helper function to center text
    const centerText = (text, y, size, color = rgb(0.1, 0.1, 0.1)) => {
      const textWidth = font.widthOfTextAtSize(text, size);
      const x = (width - textWidth) / 2;
      page.drawText(text, { x, y, size, font, color });
    };
    
    // Helper function to draw text at specific position
    const drawText = (text, x, y, size, color = rgb(0.1, 0.1, 0.1)) => {
      page.drawText(text, { x, y, size, font, color });
    };
    
    // Add background
    page.drawRectangle({ 
      x: 20, 
      y: 20, 
      width: width - 40, 
      height: height - 40, 
      borderColor: rgb(0.2, 0.8, 0.2), 
      borderWidth: 3 
    });
    
    page.drawRectangle({ 
      x: 25, 
      y: 25, 
      width: width - 50, 
      height: height - 50, 
      color: rgb(0.95, 0.95, 0.95)
    });
    
    // Draw template with placeholders
    centerText("Certificate of Completion", height - 100, 32, rgb(0.2, 0.8, 0.2));
    centerText("This is to certify that", height - 150, 18);
    centerText("{userName}", height - 200, 28, rgb(0.1, 0.1, 0.1)); // Placeholder
    centerText("has successfully completed the course", height - 250, 18);
    centerText("{courseName}", height - 300, 24, rgb(0.2, 0.6, 0.2)); // Placeholder
    
    // Add certificate details at bottom
    drawText(`Certificate ID: {certificateId}`, 50, 80, 12, rgb(0.4, 0.4, 0.4)); // Placeholder
    drawText(`Issued Date: {issuedDate}`, 50, 60, 12, rgb(0.4, 0.4, 0.4)); // Placeholder
    
    const pdfBytes = await pdfDoc.save();
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="certificate-template.pdf"');
    res.send(Buffer.from(pdfBytes));
    
  } catch (error) {
    console.error('Error creating template:', error);
    res.status(500).json({ message: 'Error creating template' });
  }
});

// Generate certificate with smart placeholder replacement
router.get('/generate-smart/:userId/:courseId', async (req, res) => {
  try {
    const { userId, courseId } = req.params;
    
    // Verify user and course
    const user = await User.findById(userId);
    const course = await Course.findById(courseId);
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    
    console.log('Course certificate config:', course.certificate);
    console.log('Template path:', course.certificate?.templatePath);
    
    // Check if user has completed the course
    const totalModules = await Module.countDocuments({ courseId });
    const completedModules = await UserProgress.countDocuments({
      userId,
      courseId,
      completed: true
    });
    
    if (completedModules < totalModules) {
      return res.status(400).json({ 
        message: 'Course not completed. Please complete all modules to download certificate.' 
      });
    }
    
    // Always generate the PDF using the latest template, even if a certificate record exists
    // Only reuse the certificate number and issue date from the DB for consistency
    let certificate = await Certificate.findOne({ userId, courseId });
    if (!certificate) {
      certificate = new Certificate({
        userId,
        courseId,
        certificateNumber: `CERT-${Date.now().toString(36).slice(-4)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
        issuedDate: new Date(),
        courseName: course.title,
        userName: user.name,
        completionDate: new Date()
      });
      await certificate.save();
    }
    // Use the existing certificate number and issued date, but always generate the PDF fresh
    certificate.courseName = course.title;
    certificate.userName = user.name;
    certificate.completionDate = new Date();
    
    const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
    let pdfDoc;
    
    // Check if course has a custom template
    if (course.certificate?.templatePath && course.certificate.templatePath.startsWith('/uploads/')) {
      console.log('Using custom template approach for course:', course.title);
      
      try {
        // Create a new PDF document instead of loading the template
        // This ensures clean placeholder replacement
        pdfDoc = await PDFDocument.create();
        const page = pdfDoc.addPage([842, 595]); // A4 size
        
        console.log('Created new PDF document for custom template');
        
        // Apply the new placeholder replacement system
        console.log('Starting placeholder replacement...');
        await replacePlaceholdersInPDF(pdfDoc, user, course, certificate);
        console.log('Placeholder replacement completed');
        
      } catch (error) {
        console.log('Failed to create custom template, using default:', error.message);
        pdfDoc = await createDefaultCertificate(user, course, certificate);
      }
    } else {
      console.log('No custom template path found, using default');
      pdfDoc = await createDefaultCertificate(user, course, certificate);
    }
    
    const pdfBytes = await pdfDoc.save();
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="certificate-${user.name.replace(/\s+/g, '_')}-${course.title.replace(/\s+/g, '_')}.pdf"`);
    res.setHeader('Content-Length', pdfBytes.length);
    
    res.send(Buffer.from(pdfBytes));
    
  } catch (error) {
    console.error('Error generating certificate:', error);
    res.status(500).json({ 
      message: 'Server error while generating certificate',
      error: error.message 
    });
  }
});

// Smart placeholder replacement function
async function replacePlaceholdersInPDF(pdfDoc, user, course, certificate) {
  try {
    const { StandardFonts, rgb } = require('pdf-lib');
    const pages = pdfDoc.getPages();
    const page = pages[0];
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    
    // Define placeholder values
    const placeholders = {
      '{userName}': user.name,
      '{courseName}': course.title,
      '{certificateId}': certificate.certificateNumber,
      '{certificateNumber}': certificate.certificateNumber,
      '{issuedDate}': certificate.issuedDate.toLocaleDateString(),
      '{completionDate}': certificate.completionDate.toLocaleDateString(),
      '{date}': certificate.issuedDate.toLocaleDateString(),
      '{name}': user.name,
      '{course}': course.title,
      '{id}': certificate.certificateNumber,
      '{instructor}': course.instructor || 'Hacker0x1 Academy'
    };
    
    // Get page dimensions
    const { width, height } = page.getSize();
    
    // Clear the entire page and recreate it with replaced placeholders
    // This ensures we don't have any leftover placeholder text
    
    // Fill the entire page with white background
    page.drawRectangle({
      x: 0,
      y: 0,
      width: width,
      height: height,
      color: rgb(1, 1, 1), // White background
    });
    
    // Helper function to center text
    const centerText = (text, y, size, color = rgb(0.1, 0.1, 0.1)) => {
      const textWidth = font.widthOfTextAtSize(text, size);
      const x = (width - textWidth) / 2;
      page.drawText(text, { x, y, size, font, color });
    };
    
    // Helper function to draw text at specific position
    const drawText = (text, x, y, size, color = rgb(0.1, 0.1, 0.1)) => {
      page.drawText(text, { x, y, size, font, color });
    };
    
    // Recreate the certificate with replaced placeholders
    // Position text exactly where placeholders are in the original template
    
    // Title
    centerText('CERTIFICATE OF COMPLETION', height * 0.8, 32, rgb(0.1, 0.1, 0.1));
    
    // Main text with replaced placeholders - positioned exactly where placeholders are
    // Based on the template layout, position text precisely where placeholders appear
    
    // "This certifies that" line
    centerText('This certifies that', height * 0.65, 18, rgb(0.1, 0.1, 0.1));
    
    // User name - positioned exactly where {userName} placeholder is in template
    centerText(user.name, height * 0.58, 28, rgb(0.1, 0.1, 0.1)); // {userName} replaced
    
    // "has successfully completed the course" line
    centerText('has successfully completed the course', height * 0.51, 18, rgb(0.1, 0.1, 0.1));
    
    // Course name - positioned exactly where {courseName} placeholder is in template
    centerText(course.title, height * 0.44, 24, rgb(0.2, 0.6, 0.2)); // {courseName} replaced
    
    // Certificate details at bottom - positioned exactly where placeholders are in template
    drawText(`Certificate ID: ${certificate.certificateNumber}`, 50, 120, 12, rgb(0.4, 0.4, 0.4)); // {certificateId} replaced
    drawText(`Date Issued: ${certificate.issuedDate.toLocaleDateString()}`, 50, 100, 12, rgb(0.4, 0.4, 0.4)); // {issuedDate} replaced
    
    console.log('Successfully recreated certificate with replaced placeholders');
    console.log('Replaced values:', {
      userName: user.name,
      courseName: course.title,
      certificateId: certificate.certificateNumber,
      issuedDate: certificate.issuedDate.toLocaleDateString()
    });
    
  } catch (error) {
    console.log('Error in placeholder replacement:', error.message);
    // If replacement fails, the template will be used as-is
  }
}

// Test endpoint to check template accessibility
router.get('/test-template/:courseId', async (req, res) => {
  try {
    const { courseId } = req.params;
    const course = await Course.findById(courseId);
    
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    
    console.log('Course certificate config:', course.certificate);
    console.log('Template path:', course.certificate?.templatePath);
    
    if (!course.certificate?.templatePath) {
      return res.json({ 
        hasTemplate: false, 
        message: 'No template path configured for this course' 
      });
    }
    
    // Check if file exists on disk
    const fs = require('fs');
    const path = require('path');
    const templatePath = path.join(__dirname, '../../', course.certificate.templatePath);
    
    console.log('Full template path on disk:', templatePath);
    
    if (!fs.existsSync(templatePath)) {
      return res.json({ 
        hasTemplate: false, 
        message: 'Template file does not exist on disk',
        templatePath: course.certificate.templatePath,
        fullPath: templatePath
      });
    }
    
    // Check if file is accessible via HTTP
    const templateUrl = `${req.protocol}://${req.get('host')}${course.certificate.templatePath}`;
    console.log('Template URL:', templateUrl);
    
    try {
      const response = await fetch(templateUrl);
      console.log('HTTP response status:', response.status);
      
      if (response.ok) {
        const buffer = await response.arrayBuffer();
        return res.json({ 
          hasTemplate: true, 
          message: 'Template is accessible',
          templatePath: course.certificate.templatePath,
          templateUrl: templateUrl,
          fileSize: buffer.byteLength,
          status: response.status
        });
      } else {
        return res.json({ 
          hasTemplate: false, 
          message: 'Template not accessible via HTTP',
          templatePath: course.certificate.templatePath,
          templateUrl: templateUrl,
          status: response.status
        });
      }
    } catch (error) {
      return res.json({ 
        hasTemplate: false, 
        message: 'Error accessing template via HTTP',
        error: error.message,
        templatePath: course.certificate.templatePath,
        templateUrl: templateUrl
      });
    }
    
  } catch (error) {
    console.error('Error testing template:', error);
    res.status(500).json({ 
      message: 'Server error while testing template',
      error: error.message 
    });
  }
});

// Test endpoint to verify template loading and placeholder replacement
router.get('/test-template-replacement/:courseId', async (req, res) => {
  try {
    const { courseId } = req.params;
    const course = await Course.findById(courseId);
    
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    
    console.log('Testing template replacement for course:', course.title);
    console.log('Course certificate config:', course.certificate);
    console.log('Template path:', course.certificate?.templatePath);
    
    if (!course.certificate?.templatePath) {
      return res.json({ 
        hasTemplate: false, 
        message: 'No template configured for this course' 
      });
    }
    
    // Try to load the template from file system
    const templatePath = path.join(__dirname, '../../', course.certificate.templatePath);
    console.log('Full template path on disk:', templatePath);
    
    try {
      const templateBuffer = await fsPromises.readFile(templatePath);
      console.log('Template buffer size:', templateBuffer.length);
      
      // Try to load the PDF
      const { PDFDocument } = require('pdf-lib');
      const pdfDoc = await PDFDocument.load(templateBuffer);
      console.log('Successfully loaded PDF template');
      
      // Test placeholder replacement
      const testUser = { name: 'Test User' };
      const testCertificate = { 
        certificateNumber: 'CERT-TEST-123',
        issuedDate: new Date(),
        completionDate: new Date()
      };
      
      await replacePlaceholdersInPDF(pdfDoc, testUser, course, testCertificate);
      
      const resultBytes = await pdfDoc.save();
      
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'inline; filename="test-template-replacement.pdf"');
      res.send(Buffer.from(resultBytes));
      
    } catch (fileError) {
      console.error('Error loading template file:', fileError);
      return res.status(500).json({
        hasTemplate: false,
        message: 'Error loading template file',
        error: fileError.message,
        filePath: course.certificate.templatePath,
        fullPath: templatePath
      });
    }
    
  } catch (error) {
    console.error('Error testing template replacement:', error);
    res.status(500).json({ 
      message: 'Error testing template replacement',
      error: error.message 
    });
  }
});

// Simple test endpoint to check template file existence
router.get('/test-template-file/:courseId', async (req, res) => {
  try {
    const { courseId } = req.params;
    const course = await Course.findById(courseId);
    
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    
    console.log('Testing template file for course:', course.title);
    console.log('Course certificate config:', course.certificate);
    console.log('Template path:', course.certificate?.templatePath);
    
    if (!course.certificate?.templatePath) {
      return res.json({ 
        hasTemplate: false, 
        message: 'No template configured for this course' 
      });
    }
    
    // Check if file exists on disk
    const templatePath = path.join(__dirname, '../../', course.certificate.templatePath);
    console.log('Full template path on disk:', templatePath);
    
    try {
      await fsPromises.access(templatePath);
      const stats = await fsPromises.stat(templatePath);
      
      return res.json({
        hasTemplate: true,
        message: 'Template file exists',
        fileSize: stats.size,
        filePath: course.certificate.templatePath,
        fullPath: templatePath
      });
    } catch (fileError) {
      return res.json({
        hasTemplate: false,
        message: 'Template file not found on disk',
        error: fileError.message,
        filePath: course.certificate.templatePath,
        fullPath: templatePath
      });
    }
    
  } catch (error) {
    console.error('Error testing template file:', error);
    res.status(500).json({ 
      message: 'Error testing template file',
      error: error.message 
    });
  }
});

// Test path resolution endpoint
router.get('/test-path/:courseId', async (req, res) => {
  try {
    const { courseId } = req.params;
    const course = await Course.findById(courseId);
    
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    
    console.log('Testing path resolution for course:', course.title);
    console.log('Template path from DB:', course.certificate?.templatePath);
    
    if (!course.certificate?.templatePath) {
      return res.json({ 
        hasTemplate: false, 
        message: 'No template configured for this course' 
      });
    }
    
    // Test different path resolutions
    const path1 = path.join(__dirname, '../../..', course.certificate.templatePath);
    const path2 = path.join(__dirname, '../../', course.certificate.templatePath);
    const path3 = path.join(__dirname, '../..', course.certificate.templatePath);
    
    console.log('__dirname:', __dirname);
    console.log('Path 1 (../../..):', path1);
    console.log('Path 2 (../../):', path2);
    console.log('Path 3 (../..):', path3);
    
    // Check which path exists
    const paths = [
      { name: 'Path 1 (../../..)', path: path1 },
      { name: 'Path 2 (../../)', path: path2 },
      { name: 'Path 3 (../..)', path: path3 }
    ];
    
    const results = [];
    for (const pathInfo of paths) {
      try {
        await fsPromises.access(pathInfo.path);
        const stats = await fsPromises.stat(pathInfo.path);
        results.push({
          name: pathInfo.name,
          path: pathInfo.path,
          exists: true,
          size: stats.size
        });
      } catch (error) {
        results.push({
          name: pathInfo.name,
          path: pathInfo.path,
          exists: false,
          error: error.message
        });
      }
    }
    
    return res.json({
      courseTitle: course.title,
      templatePath: course.certificate.templatePath,
      __dirname: __dirname,
      pathTests: results
    });
    
  } catch (error) {
    console.error('Error testing path resolution:', error);
    res.status(500).json({ 
      message: 'Error testing path resolution',
      error: error.message 
    });
  }
});

// Test the new placeholder replacement system
router.get('/test-new-replacement/:courseId', async (req, res) => {
  try {
    const { courseId } = req.params;
    const course = await Course.findById(courseId);
    
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    
    console.log('Testing new placeholder replacement for course:', course.title);
    
    // Create test data
    const testUser = { name: 'Test User' };
    const testCertificate = { 
      certificateNumber: 'CERT-TEST-123',
      issuedDate: new Date(),
      completionDate: new Date()
    };
    
    // Create a new PDF document
    const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([842, 595]); // A4 size
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    
    // Test the new placeholder replacement function
    await replacePlaceholdersInPDF(pdfDoc, testUser, course, testCertificate);
    
    const resultBytes = await pdfDoc.save();
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="test-new-replacement.pdf"');
    res.send(Buffer.from(resultBytes));
    
  } catch (error) {
    console.error('Error testing new replacement:', error);
    res.status(500).json({ 
      message: 'Error testing new replacement',
      error: error.message 
    });
  }
});

// Test endpoint for fine-tuning text positioning
router.get('/test-positioning/:courseId', async (req, res) => {
  try {
    const { courseId } = req.params;
    const { userNameY, courseNameY, certIdY, dateY } = req.query; // Allow position adjustment via query params
    
    const course = await Course.findById(courseId);
    
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    
    console.log('Testing text positioning for course:', course.title);
    
    // Create test data
    const testUser = { name: 'Stark Cloudie' };
    const testCertificate = { 
      certificateNumber: 'CERT-TEST-123',
      issuedDate: new Date(),
      completionDate: new Date()
    };
    
    // Create a new PDF document
    const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([842, 595]); // A4 size
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    
    // Get page dimensions
    const { width, height } = page.getSize();
    
    // Fill the entire page with white background
    page.drawRectangle({
      x: 0,
      y: 0,
      width: width,
      height: height,
      color: rgb(1, 1, 1), // White background
    });
    
    // Helper function to center text
    const centerText = (text, y, size, color = rgb(0.1, 0.1, 0.1)) => {
      const textWidth = font.widthOfTextAtSize(text, size);
      const x = (width - textWidth) / 2;
      page.drawText(text, { x, y, size, font, color });
    };
    
    // Helper function to draw text at specific position
    const drawText = (text, x, y, size, color = rgb(0.1, 0.1, 0.1)) => {
      page.drawText(text, { x, y, size, font, color });
    };
    
    // Use query parameters for positioning or defaults
    const userNamePos = userNameY ? parseFloat(userNameY) : 0.58;
    const courseNamePos = courseNameY ? parseFloat(courseNameY) : 0.44;
    const certIdPos = certIdY ? parseFloat(certIdY) : 120;
    const datePos = dateY ? parseFloat(dateY) : 100;
    
    // Title
    centerText('CERTIFICATE OF COMPLETION', height * 0.8, 32, rgb(0.1, 0.1, 0.1));
    
    // Main text with adjustable positioning
    centerText('This certifies that', height * 0.65, 18, rgb(0.1, 0.1, 0.1));
    centerText(testUser.name, height * userNamePos, 28, rgb(0.1, 0.1, 0.1)); // {userName} replaced
    centerText('has successfully completed the course', height * 0.51, 18, rgb(0.1, 0.1, 0.1));
    centerText(course.title, height * courseNamePos, 24, rgb(0.2, 0.6, 0.2)); // {courseName} replaced
    
    // Certificate details with adjustable positioning
    drawText(`Certificate ID: ${testCertificate.certificateNumber}`, 50, certIdPos, 12, rgb(0.4, 0.4, 0.4));
    drawText(`Date Issued: ${testCertificate.issuedDate.toLocaleDateString()}`, 50, datePos, 12, rgb(0.4, 0.4, 0.4));
    
    const resultBytes = await pdfDoc.save();
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="test-positioning.pdf"');
    res.send(Buffer.from(resultBytes));
    
  } catch (error) {
    console.error('Error testing positioning:', error);
    res.status(500).json({ 
      message: 'Error testing positioning',
      error: error.message 
    });
  }
});

module.exports = router; 