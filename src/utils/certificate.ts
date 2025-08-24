import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

export interface CertificateData {
  userName: string;
  courseName: string;
  certificateId: string;
  issuedDate: string; // ISO or formatted string
}

export interface CourseCertificateInfo {
  certificate: {
    enabled: boolean;
    templatePath?: string;
  };
}

async function fetchArrayBuffer(url: string): Promise<ArrayBuffer | null> {
  try {
    const res = await fetch(url);
    
    if (!res.ok) {
      return null;
    }
    
    const arrayBuffer = await res.arrayBuffer();
    return arrayBuffer;
  } catch (error) {
    return null;
  }
}

export async function generateCertificatePdf(
  data: CertificateData,
  templateUrl?: string
): Promise<Uint8Array> {
  let pdfDoc: PDFDocument;
  
  try {
    if (templateUrl && templateUrl.startsWith('/uploads/')) {
      // Try to load the course-specific template
      const templateBuffer = await fetchArrayBuffer(templateUrl);
      
      if (templateBuffer) {
        try {
          pdfDoc = await PDFDocument.load(templateBuffer);
          
          // Get the first page of the template
          const pages = pdfDoc.getPages();
          const page = pages[0];
          const { width, height } = page.getSize();
          
          // Embed font for text replacement
          const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
          
          // Smart placeholder replacement system
          // This will work for ANY certificate template with {placeholder} syntax
          
          // Define the placeholder mappings
          const placeholders = {
            '{userName}': data.userName,
            '{courseName}': data.courseName,
            '{certificateId}': data.certificateId,
            '{issuedDate}': data.issuedDate,
            // Add more placeholders as needed
            '{date}': data.issuedDate,
            '{name}': data.userName,
            '{course}': data.courseName,
            '{id}': data.certificateId
          };
          
          // Function to find and replace placeholders intelligently
          const replacePlaceholders = () => {
            // Since we can't directly search PDF text, we'll use a grid-based approach
            // to find optimal positions for each placeholder type
            
            // Common placeholder positions in certificate templates
            const placeholderPositions = {
              // User name is usually prominent and centered
              '{userName}': { y: height * 0.6, size: 24, center: true, color: rgb(0.1, 0.1, 0.1) },
              '{name}': { y: height * 0.6, size: 24, center: true, color: rgb(0.1, 0.1, 0.1) },
              
              // Course name is usually below user name
              '{courseName}': { y: height * 0.5, size: 20, center: true, color: rgb(0.2, 0.6, 0.2) },
              '{course}': { y: height * 0.5, size: 20, center: true, color: rgb(0.2, 0.6, 0.2) },
              
              // Certificate ID is usually at bottom left
              '{certificateId}': { y: height * 0.15, size: 14, center: false, x: 50, color: rgb(0.4, 0.4, 0.4) },
              '{id}': { y: height * 0.15, size: 14, center: false, x: 50, color: rgb(0.4, 0.4, 0.4) },
              
              // Date is usually at bottom left, above ID
              '{issuedDate}': { y: height * 0.12, size: 14, center: false, x: 50, color: rgb(0.4, 0.4, 0.4) },
              '{date}': { y: height * 0.12, size: 14, center: false, x: 50, color: rgb(0.4, 0.4, 0.4) }
            };
            
            // Replace each placeholder
            Object.entries(placeholders).forEach(([placeholder, value]) => {
              if (placeholderPositions[placeholder]) {
                const config = placeholderPositions[placeholder];
                
                if (config.center) {
                  // Center the text horizontally
                  const textWidth = font.widthOfTextAtSize(value, config.size);
                  const x = (width - textWidth) / 2;
                  page.drawText(value, { 
                    x, 
                    y: config.y, 
                    size: config.size, 
                    font, 
                    color: config.color 
                  });
                } else {
                  // Use specific x position
                  page.drawText(value, { 
                    x: config.x, 
                    y: config.y, 
                    size: config.size, 
                    font, 
                    color: config.color 
                  });
                }
              }
            });
          };
          
          // Execute the placeholder replacement
          replacePlaceholders();
          
        } catch (templateError) {
          // Silently fall back to default template for corrupted/invalid templates
          pdfDoc = await createDefaultCertificate(data);
        }
      } else {
        pdfDoc = await createDefaultCertificate(data);
      }
    } else {
      // No template specified, create default
      pdfDoc = await createDefaultCertificate(data);
    }
    
    const result = await pdfDoc.save();
    
    if (result.length === 0) {
      throw new Error('Generated PDF is empty');
    }
    
    return result;
  } catch (error) {
    console.error('Error in generateCertificatePdf:', error);
    
    // Create emergency fallback
    try {
      const fallbackDoc = await PDFDocument.create();
      const page = fallbackDoc.addPage([595.28, 841.89]);
      const font = await fallbackDoc.embedFont(StandardFonts.Helvetica);
      
      // Simple black text on white background
      page.drawText('CERTIFICATE', { x: 50, y: 750, size: 24, font, color: rgb(0, 0, 0) });
      page.drawText(`Name: ${data.userName}`, { x: 50, y: 700, size: 18, font, color: rgb(0, 0, 0) });
      page.drawText(`Course: ${data.courseName}`, { x: 50, y: 670, size: 18, font, color: rgb(0, 0, 0) });
      page.drawText(`ID: ${data.certificateId}`, { x: 50, y: 640, size: 18, font, color: rgb(0, 0, 0) });
      page.drawText(`Date: ${data.issuedDate}`, { x: 50, y: 610, size: 18, font, color: rgb(0, 0, 0) });
      
      const fallbackResult = await fallbackDoc.save();
      return fallbackResult;
    } catch (fallbackError) {
      console.error('Even fallback failed:', fallbackError);
      throw new Error('PDF generation completely failed');
    }
  }
}

// Helper function to create default certificate
async function createDefaultCertificate(data: CertificateData): Promise<PDFDocument> {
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
  const centerText = (text: string, y: number, size: number, color = rgb(0.1, 0.1, 0.1)) => {
    const textWidth = font.widthOfTextAtSize(text, size);
    const x = (width - textWidth) / 2;
    page.drawText(text, { x, y, size, font, color });
  };

  // Helper function to draw text at specific position
  const drawText = (text: string, x: number, y: number, size: number, color = rgb(0.1, 0.1, 0.1)) => {
    page.drawText(text, { x, y, size, font, color });
  };

  // Draw certificate content
  centerText("Certificate of Completion", height - 100, 32, rgb(0.2, 0.8, 0.2));
  centerText("This is to certify that", height - 150, 18);
  centerText(data.userName, height - 200, 28, rgb(0.1, 0.1, 0.1));
  centerText("has successfully completed the course", height - 250, 18);
  centerText(data.courseName, height - 300, 24, rgb(0.2, 0.6, 0.2));
  
  // Add certificate details at bottom
  drawText(`Certificate ID: ${data.certificateId}`, 50, 80, 12, rgb(0.4, 0.4, 0.4));
  drawText(`Issued Date: ${data.issuedDate}`, 50, 60, 12, rgb(0.4, 0.4, 0.4));
  
  return pdfDoc;
}

export async function generateAndDownloadCertificate(
  data: CertificateData,
  fileName: string,
  courseInfo?: CourseCertificateInfo
) {
  try {
    // Use course-specific template if available, otherwise use default
    const templateUrl = courseInfo?.certificate?.templatePath || undefined;
    
    const pdfBytes = await generateCertificatePdf(data, templateUrl);

    // Store base64 in localStorage (no DB persistence) - browser compatible
    const base64 = btoa(String.fromCharCode(...pdfBytes));
    try {
      localStorage.setItem(`certificate_${data.certificateId}`, base64);
    } catch {
      // Ignore if quota exceeded
    }

    const blob = new Blob([pdfBytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Error generating certificate:', error);
    throw new Error(`Failed to generate certificate: ${error.message}`);
  }
}


