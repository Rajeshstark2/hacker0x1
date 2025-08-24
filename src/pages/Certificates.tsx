import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { motion } from 'framer-motion';
import { useToast } from '../hooks/use-toast';
import { generateAndDownloadCertificate } from '../utils/certificate';
import {
  ArrowDownTrayIcon as Download,
  EyeIcon as Eye,
  ShareIcon as Share,
  CalendarIcon as Calendar,
  TrophyIcon as Award,
  FunnelIcon as Filter,
  MagnifyingGlassIcon as Search,
  CheckCircleIcon as CheckCircle,
  XCircleIcon as XCircle
} from '@heroicons/react/24/outline';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

// Simple QR code placeholder component until react-qr-code loads
const QRCodePlaceholder = ({ value, size }: { value: string; size: number }) => (
  <div 
    className="bg-white p-4 rounded-lg flex items-center justify-center"
    style={{ width: size + 32, height: size + 32 }}
  >
    <div className="text-center text-black text-xs">
      <div className="mb-2">QR Code</div>
      <div className="text-[8px] break-all">{value.slice(-8)}</div>
    </div>
  </div>
);

interface Certificate {
  _id: string;
  userId: string;
  courseId: string;
  certificateNumber: string;
  courseName: string;
  userName: string;
  issuedDate: string;
  completionDate: string;
  courseId_details?: {
    _id: string;
    title: string;
    instructor: string;
    thumbnail: string;
  };
  templatePath?: string; // Added for client-side generation
}

// Certificate verification interface
interface CertificateVerification {
  isValid: boolean;
  certificate?: {
    courseName: string;
    userName: string;
    issuedDate: string;
    instructor: string;
    status: string;
  };
  message: string;
}

const Certificates = () => {
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [selectedCertificate, setSelectedCertificate] = useState<Certificate | null>(null);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState<string | null>(null);
  
  // Certificate verification state
  const [verificationId, setVerificationId] = useState('');
  const [verificationResult, setVerificationResult] = useState<CertificateVerification | null>(null);
  const [verifying, setVerifying] = useState(false);
  
  const { user, token } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (!user?._id) return;
    fetchCertificates();
  }, [user?._id, token]);

  // Certificate verification function
  const verifyCertificate = async () => {
    if (!verificationId.trim()) {
      toast({
        title: "Error",
        description: "Please enter a certificate ID",
        variant: "destructive",
      });
      return;
    }

    setVerifying(true);
    setVerificationResult(null);

    try {
      // Use backend API for certificate verification
      const response = await fetch(`/api/certificates/verify-public/${verificationId.trim()}`);
      const data = await response.json();

      if (response.ok && data.isValid) {
        setVerificationResult({
          isValid: true,
          certificate: {
            courseName: data.certificate.courseName,
            userName: data.certificate.userName,
            issuedDate: formatDate(data.certificate.issuedDate),
            instructor: data.certificate.instructor,
            status: 'Valid'
          },
          message: 'Certificate verified successfully!'
        });
        
        toast({
          title: "Success",
          description: "Certificate verified successfully!",
        });
      } else {
        setVerificationResult({
          isValid: false,
          message: data.message || 'Certificate not found or invalid ID'
        });
        
        toast({
          title: "Error",
          description: data.message || "Certificate not found or invalid ID",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Verification error:', error);
      setVerificationResult({
        isValid: false,
        message: 'Error during verification. Please try again.'
      });
      
      toast({
        title: "Error",
        description: "Error during verification. Please try again.",
        variant: "destructive",
      });
    } finally {
      setVerifying(false);
    }
  };

  // Function to ensure certificates exist for all completed courses
  const ensureCertificatesForCompletedCourses = async () => {
    try {
      // Check if user exists
      if (!user || !user._id) {
        console.warn('User not available for certificate creation');
        return;
      }
      
      // Fetch user progress to find completed courses
      const progressResponse = await fetch(`/api/progress/user/${user._id}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      
      if (progressResponse.ok) {
        const progressData = await progressResponse.json();
        const completedCourses = progressData.filter((progress: any) => progress.completed);
        
        console.log(`Found ${completedCourses.length} completed courses`);
        
        // For each completed course, check if certificate exists
        for (const progress of completedCourses) {
          // Extract courseId properly - handle different formats
          let courseId = null;
          
          if (progress.courseId) {
            if (typeof progress.courseId === 'object' && progress.courseId._id) {
              courseId = progress.courseId._id;
            } else if (typeof progress.courseId === 'string') {
              courseId = progress.courseId;
            }
          }
          
          // Skip if no valid courseId found
          if (!courseId) {
            console.warn('No valid courseId found in progress:', progress);
            continue;
          }
          
          try {
            // Check if certificate already exists
            const certificateCheckResponse = await fetch(`/api/certificates/user/${user._id}/course/${courseId}`, {
              headers: {
                Authorization: `Bearer ${token}`
              }
            });
            
            // If certificate doesn't exist (404), create it
            if (certificateCheckResponse.status === 404) {
              try {
                const createResponse = await fetch(`/api/certificates/generate-smart/${user._id}/${courseId}`, {
                  headers: {
                    Authorization: `Bearer ${token}`
                  }
                });
                
                if (createResponse.ok) {
                  console.log(`Created certificate for course ${courseId}`);
                } else {
                  console.error(`Failed to create certificate for course ${courseId}:`, await createResponse.text());
                }
              } catch (error) {
                console.error(`Failed to create certificate for course ${courseId}:`, error);
              }
            } else {
              console.log(`Certificate already exists for course ${courseId}`);
            }
          } catch (error) {
            console.error(`Error checking/creating certificate for course ${courseId}:`, error);
          }
        }
      }
    } catch (error) {
      console.error('Error ensuring certificates:', error);
    }
  };

  const fetchCertificates = async () => {
    try {
      setLoading(true);
      
      // Check if user exists
      if (!user || !user._id) {
        console.warn('User not available for fetching certificates');
        setCertificates([]);
        return;
      }
      
      // First, check for completed courses without certificates and create them
      try {
        await ensureCertificatesForCompletedCourses();
      } catch (error) {
        console.warn('Failed to ensure certificates, continuing with existing ones:', error);
      }
      
      // Fetch real certificates from the database
      const certificatesResponse = await fetch(`/api/certificates/user/${user._id}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      
      if (certificatesResponse.ok) {
        const data = await certificatesResponse.json();
        const certificates = data.certificates || [];
        
        console.log(`Fetched ${certificates.length} certificates from database`);
        
        // Fetch additional course details for each certificate
        const certificatesWithDetails = await Promise.all(
          certificates.map(async (certificate: any) => {
            try {
              // Extract courseId properly
              let courseId = certificate.courseId;
              if (typeof courseId === 'object' && courseId._id) {
                courseId = courseId._id;
              }
              
              if (!courseId) {
                console.warn('No valid courseId found in certificate:', certificate);
                return certificate;
              }
              
              const courseResponse = await fetch(`/api/courses/${courseId}`);
              if (courseResponse.ok) {
                const courseData = await courseResponse.json();
                return {
                  ...certificate,
                  courseId: courseId, // Ensure courseId is a string
                  courseId_details: courseData,
                  templatePath: courseData.certificate?.templatePath,
                  completed: true
                };
              } else {
                console.error(`Failed to fetch course details for ${courseId}:`, courseResponse.status);
                return certificate;
              }
            } catch (error) {
              console.error('Error fetching course details:', error);
              return certificate;
            }
          })
        );
        
        setCertificates(certificatesWithDetails);
      } else {
        throw new Error('Failed to fetch certificates');
      }
    } catch (error) {
      console.error('Error fetching certificates:', error);
      toast({
        title: "Error",
        description: "Failed to load certificates",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const downloadCertificate = async (certificate: Certificate, format: 'image' | 'pdf' = 'pdf') => {
    try {
      setDownloading(certificate._id);
      
      // Use backend API to download certificate with smart placeholder replacement
      const response = await fetch(`/api/certificates/generate-smart/${certificate.userId}/${certificate.courseId}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to download certificate');
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `certificate-${certificate.courseName.replace(/\s+/g, '_')}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      toast({
        title: "Success",
        description: "Certificate downloaded successfully",
      });
    } catch (error) {
      console.error('Error downloading certificate:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to download certificate",
        variant: "destructive",
      });
    } finally {
      setDownloading(null);
    }
  };

  const filters = ['All', 'Recent', 'Older'];

  const filteredCertificates = certificates.filter(cert => {
    if (selectedFilter === 'All') return true;
    if (selectedFilter === 'Recent') {
      const issueDate = new Date(cert.issuedDate);
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      return issueDate >= thirtyDaysAgo;
    }
    if (selectedFilter === 'Older') {
      const issueDate = new Date(cert.issuedDate);
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      return issueDate < thirtyDaysAgo;
    }
    return true;
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <div className="min-h-screen bg-background pt-20">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="text-4xl md:text-6xl font-bold mb-4 section-header">
            Certificates
          </h1>
          <p className="text-xl text-muted-foreground font-mono">
            Your cybersecurity achievements and credentials
          </p>
        </motion.div>

        {/* Certificate Verification Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-12"
        >
          <Card className="glass-card border-primary/20 max-w-2xl mx-auto">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl text-primary mb-2">
                 Verify Certificate
              </CardTitle>
              <p className="text-muted-foreground">
                Enter a certificate ID to verify its authenticity
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-3">
                <Input
                  type="text"
                  placeholder="Enter Certificate ID (e.g., CERT-abc1-XYZ2)"
                  value={verificationId}
                  onChange={(e) => setVerificationId(e.target.value)}
                  className="flex-1 font-mono"
                  onKeyPress={(e) => e.key === 'Enter' && verifyCertificate()}
                />
                <Button 
                  onClick={verifyCertificate}
                  disabled={verifying || !verificationId.trim()}
                  className="font-mono"
                >
                  {verifying ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Verifying...
                    </>
                  ) : (
                    <>
                      <Search className="h-4 w-4 mr-2" />
                      Verify
                    </>
                  )}
                </Button>
              </div>

              {/* Verification Result */}
              {verificationResult && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className={`p-4 rounded-lg border ${
                    verificationResult.isValid 
                      ? 'bg-green-500/10 border-green-500/30 text-green-400' 
                      : 'bg-red-500/10 border-red-500/30 text-red-400'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {verificationResult.isValid ? (
                      <CheckCircle className="h-5 w-5 text-green-400" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-400" />
                    )}
                    <div>
                      <div className="font-semibold">
                        {verificationResult.isValid ? 'Certificate Verified!' : 'Verification Failed'}
                      </div>
                      <div className="text-sm opacity-80">{verificationResult.message}</div>
                    </div>
                  </div>

                  {/* Certificate Details if Valid */}
                  {verificationResult.isValid && verificationResult.certificate && (
                    <div className="mt-4 pt-4 border-t border-current/20 space-y-2 text-sm">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <span className="opacity-70">Course:</span>
                          <div className="font-semibold">{verificationResult.certificate.courseName}</div>
                        </div>
                        <div>
                          <span className="opacity-70">Student:</span>
                          <div className="font-semibold">{verificationResult.certificate.userName}</div>
                        </div>
                        <div>
                          <span className="opacity-70">Instructor:</span>
                          <div className="font-semibold">{verificationResult.certificate.instructor}</div>
                        </div>
                        <div>
                          <span className="opacity-70">Issued:</span>
                          <div className="font-semibold">{verificationResult.certificate.issuedDate}</div>
                        </div>
                      </div>
                      <div className="text-center mt-3">
                        <span className="px-3 py-1 rounded-full text-xs font-mono bg-green-500/20 text-green-500 border border-green-500/30">
                          ✓ {verificationResult.certificate.status}
                        </span>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Filter Buttons */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="flex flex-wrap justify-center gap-2 mb-8"
        >
          {filters.map((filter) => (
            <button
              key={filter}
              onClick={() => setSelectedFilter(filter)}
              className={`px-4 py-2 rounded-lg font-mono text-sm transition-all duration-300 ${
                selectedFilter === filter
                  ? 'bg-primary text-background'
                  : 'bg-card border border-primary/30 text-foreground hover:border-primary/60'
              }`}
            >
              {filter}
            </button>
          ))}
        </motion.div>

        {/* Certificates Grid */}
        {loading ? (
          <div className="text-center text-primary font-mono py-12">Loading certificates...</div>
        ) : certificates.length === 0 ? (
          <div className="text-center py-12">
            <Award className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">No Certificates Yet</h3>
            <p className="text-muted-foreground">Complete courses to earn your first certificate!</p>
          </div>
        ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCertificates.map((certificate, index) => (
            <motion.div
              key={certificate._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ y: -5 }}
              className="group cursor-pointer"
              onClick={() => setSelectedCertificate(certificate)}
            >
              <Card className="glass-card border-primary/20 hover:border-primary/60 transition-all duration-500">
                <CardHeader className="text-center">
                  <div className="mx-auto mb-4">
                    <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center">
                      <CheckCircle className="h-8 w-8 text-primary" />
                    </div>
                  </div>
                  <CardTitle className="text-lg group-hover:text-primary transition-colors">
                    {certificate.courseName}
                  </CardTitle>
                  <p className="text-sm text-muted-foreground font-mono">
                    {certificate.courseId_details?.instructor || 'Hacker0x1 Academy'}
                  </p>
                </CardHeader>

                <CardContent className="space-y-4">
                  {/* Status Badge */}
                  <div className="text-center">
                    <span className="px-3 py-1 rounded-full text-xs font-mono bg-green-500/20 text-green-500 border border-green-500/30">
                      Completed
                    </span>
                  </div>

                  {/* Certificate Info */}
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Issued:</span>
                      <span className="font-mono">{formatDate(certificate.issuedDate)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">ID:</span>
                      <span className="font-mono text-xs">{certificate.certificateNumber}</span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-2">
                    <Button 
                      size="sm" 
                      className="flex-1 font-mono"
                      onClick={(e) => {
                        e.stopPropagation();
                        downloadCertificate(certificate, 'image');
                      }}
                      disabled={downloading === certificate._id}
                    >
                      <Download className="h-4 w-4 mr-2" />
                      {downloading === certificate._id ? 'Downloading...' : 'Download'}
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={(e) => {
                        e.stopPropagation();
                        const url = `${window.location.origin}/certificates/verify/${certificate.certificateNumber}`;
                        navigator.clipboard.writeText(url);
                        toast({
                          title: "Copied",
                          description: "Verification link copied to clipboard",
                        });
                      }}
                    >
                      <Share className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
        )}

        {/* Certificate Detail Modal */}
        {selectedCertificate && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50"
            onClick={() => setSelectedCertificate(null)}
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="glass-card border border-primary/30 rounded-lg p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-center space-y-6">
                {/* Certificate Header */}
                <div className="border-b border-primary/20 pb-6">
                  <h2 className="text-3xl font-bold text-primary mb-2">Certificate of Achievement</h2>
                  <p className="text-lg text-muted-foreground font-mono">Hacker0x1 Academy</p>
                </div>

                {/* Certificate Content */}
                <div className="space-y-4">
                  <p className="text-lg">This certifies that</p>
                  <h3 className="text-2xl font-bold text-primary">{selectedCertificate.userName}</h3>
                  <p className="text-lg">has successfully completed</p>
                  <h4 className="text-xl font-bold">{selectedCertificate.courseName}</h4>
                  <p className="text-muted-foreground">from Hacker0x1 Academy</p>
                  
                  <p className="text-sm text-muted-foreground">
                    Completed on {formatDate(selectedCertificate.completionDate)}
                  </p>
                  
                  <p className="text-xs text-muted-foreground font-mono">
                    Certificate ID: {selectedCertificate.certificateNumber}
                  </p>
                </div>

                {/* QR Code */}
                <div className="flex justify-center">
                  <QRCodePlaceholder 
                    value={`${window.location.origin}/certificates/verify/${selectedCertificate.certificateNumber}`} 
                    size={120}
                  />
                </div>

                {/* Action Buttons */}
                <div className="flex gap-4 justify-center pt-6 border-t border-primary/20">
                  <Button
                    variant="outline"
                    onClick={() => downloadCertificate(selectedCertificate, 'image')}
                    disabled={downloading === selectedCertificate._id}
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Download Certificate
                  </Button>
                  <Button variant="outline" onClick={() => setSelectedCertificate(null)}>
                    Close
                  </Button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default Certificates;
