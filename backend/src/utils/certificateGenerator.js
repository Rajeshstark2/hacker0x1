const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

class CertificateGenerator {
  constructor() {
    this.templatePath = path.join(__dirname, '../../../certificate_temp.png');
  }

  async generateCertificate(userData) {
    try {
      const { userName, courseName, completionDate, certificateId } = userData;
      
      // Read the template image
      if (!fs.existsSync(this.templatePath)) {
        throw new Error('Certificate template not found');
      }

      const templateBuffer = fs.readFileSync(this.templatePath);
      
      // Get image dimensions to calculate text positioning
      const { width, height } = await sharp(templateBuffer).metadata();
      
      // Create SVG text overlays based on the certificate template
      // You'll need to adjust these coordinates based on your actual template layout
      const svgOverlay = `
        <svg width="${width}" height="${height}">
          <style>
            .user-name { 
              fill: #2c3e50; 
              font-family: 'Playfair Display', serif; 
              font-size: 42px; 
              font-weight: bold;
              text-anchor: middle;
            }
            .course-name { 
              fill: #34495e; 
              font-family: 'Open Sans', sans-serif; 
              font-size: 28px; 
              font-weight: 600;
              text-anchor: middle;
            }
            .date { 
              fill: #7f8c8d; 
              font-family: 'Open Sans', sans-serif; 
              font-size: 18px; 
              text-anchor: end;
            }
            .certificate-id { 
              fill: #95a5a6; 
              font-family: 'Open Sans', sans-serif; 
              font-size: 14px; 
              text-anchor: start;
            }
          </style>
          
          <!-- User Name - positioned in the center name area -->
          <text x="${width * 0.5}" y="${height * 0.52}" class="user-name">${userName}</text>
          
          <!-- Course Name - positioned below the user name -->
          <text x="${width * 0.5}" y="${height * 0.65}" class="course-name">${courseName}</text>
          
          <!-- Completion Date - positioned in bottom right -->
          <text x="${width * 0.82}" y="${height * 0.88}" class="date">${this.formatDate(completionDate)}</text>
          
          <!-- Certificate ID - positioned in bottom left -->
          <text x="${width * 0.18}" y="${height * 0.88}" class="certificate-id">Certificate ID: ${certificateId}</text>
        </svg>
      `;

      // Composite the text overlay onto the template
      const outputBuffer = await sharp(templateBuffer)
        .composite([
          {
            input: Buffer.from(svgOverlay),
            top: 0,
            left: 0,
          }
        ])
        .png()
        .toBuffer();

      return outputBuffer;
    } catch (error) {
      console.error('Error generating certificate:', error);
      throw error;
    }
  }

  // Alternative method using Canvas for more control
  async generateCertificateWithCanvas(userData) {
    const { createCanvas, loadImage, registerFont } = require('canvas');
    
    try {
      const { userName, courseName, completionDate, certificateId } = userData;
      
      // Load the template image
      const templateImage = await loadImage(this.templatePath);
      
      // Create canvas with same dimensions as template
      const canvas = createCanvas(templateImage.width, templateImage.height);
      const ctx = canvas.getContext('2d');
      
      // Draw the template image
      ctx.drawImage(templateImage, 0, 0);
      
      // Configure text properties for user name
      ctx.fillStyle = '#2c3e50';
      ctx.font = 'bold 42px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(userName, canvas.width * 0.5, canvas.height * 0.52);
      
      // Configure text properties for course name
      ctx.fillStyle = '#34495e';
      ctx.font = '28px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(courseName, canvas.width * 0.5, canvas.height * 0.65);
      
      // Configure text properties for date
      ctx.fillStyle = '#7f8c8d';
      ctx.font = '18px Arial';
      ctx.textAlign = 'end';
      ctx.fillText(this.formatDate(completionDate), canvas.width * 0.82, canvas.height * 0.88);
      
      // Configure text properties for certificate ID
      ctx.fillStyle = '#95a5a6';
      ctx.font = '14px Arial';
      ctx.textAlign = 'start';
      ctx.fillText(`Certificate ID: ${certificateId}`, canvas.width * 0.18, canvas.height * 0.88);
      
      return canvas.toBuffer('image/png');
    } catch (error) {
      console.error('Error generating certificate with canvas:', error);
      throw error;
    }
  }

  formatDate(date) {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  // Method to save certificate to file system (optional)
  async saveCertificate(certificateBuffer, fileName) {
    const outputPath = path.join(__dirname, '../../uploads/certificates', fileName);
    
    // Ensure directory exists
    const dir = path.dirname(outputPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    fs.writeFileSync(outputPath, certificateBuffer);
    return outputPath;
  }
}

module.exports = CertificateGenerator;
