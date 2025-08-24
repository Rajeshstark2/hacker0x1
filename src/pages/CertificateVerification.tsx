import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircleIcon as CheckCircle, XCircleIcon as XCircle, ArrowLeftIcon as ArrowLeft } from '@heroicons/react/24/outline';

interface CertificateVerification {
  isValid: boolean;
  certificate?: {
    courseName: string;
    userName: string;
    issuedDate: string;
    instructor: string;
    status: string;
    certificateNumber: string;
  };
  message: string;
}

const CertificateVerification = () => {
  const { certificateNumber } = useParams<{ certificateNumber: string }>();
  const navigate = useNavigate();
  const [verificationResult, setVerificationResult] = useState<CertificateVerification | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (certificateNumber) {
      verifyCertificate(certificateNumber);
    }
  }, [certificateNumber]);

  const verifyCertificate = async (id: string) => {
    try {
      setLoading(true);
      setError(null);

      // In a real app, this would call your backend verification endpoint
      // For now, we'll simulate verification
      const response = await fetch(`/api/certificates/verify/${id}`);
      
      if (response.ok) {
        const data = await response.json();
        setVerificationResult({
          isValid: true,
          certificate: {
            courseName: data.certificate.courseName,
            userName: data.certificate.userName,
            issuedDate: new Date(data.certificate.issuedDate).toLocaleDateString(),
            instructor: data.certificate.courseId?.instructor || 'Hacker0x1 Academy',
            status: 'Valid',
            certificateNumber: data.certificate.certificateNumber
          },
          message: 'Certificate verified successfully!'
        });
      } else {
        setVerificationResult({
          isValid: false,
          message: 'Certificate not found or invalid ID'
        });
      }
    } catch (error) {
      console.error('Verification error:', error);
      setError('Error during verification. Please try again.');
      setVerificationResult({
        isValid: false,
        message: 'Error during verification. Please try again.'
      });
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background pt-20 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary mx-auto mb-4"></div>
          <h2 className="text-2xl font-bold text-primary mb-2">Verifying Certificate...</h2>
          <p className="text-muted-foreground">Please wait while we verify the certificate</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pt-20">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <Button 
            variant="outline" 
            onClick={() => navigate('/certificates')}
            className="mb-6 font-mono"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Certificates
          </Button>
          
          <h1 className="text-4xl md:text-6xl font-bold mb-4 section-header">
            Certificate Verification
          </h1>
          <p className="text-xl text-muted-foreground font-mono">
            Verify the authenticity of a certificate
          </p>
        </motion.div>

        {/* Verification Result */}
        {verificationResult && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-w-2xl mx-auto"
          >
            <Card className={`glass-card border-2 ${
              verificationResult.isValid 
                ? 'border-green-500/50' 
                : 'border-red-500/50'
            }`}>
              <CardHeader className="text-center">
                <div className="mx-auto mb-4">
                  <div className={`w-20 h-20 rounded-full flex items-center justify-center ${
                    verificationResult.isValid 
                      ? 'bg-green-500/20' 
                      : 'bg-red-500/20'
                  }`}>
                    {verificationResult.isValid ? (
                      <CheckCircle className="h-10 w-10 text-green-500" />
                    ) : (
                      <XCircle className="h-10 w-10 text-red-500" />
                    )}
                  </div>
                </div>
                <CardTitle className={`text-2xl mb-2 ${
                  verificationResult.isValid ? 'text-green-500' : 'text-red-500'
                }`}>
                  {verificationResult.isValid ? 'Certificate Verified!' : 'Verification Failed'}
                </CardTitle>
                <p className="text-muted-foreground">{verificationResult.message}</p>
              </CardHeader>

              <CardContent className="space-y-6">
                {/* Certificate Details if Valid */}
                {verificationResult.isValid && verificationResult.certificate && (
                  <div className="space-y-4">
                    <div className="border-t border-current/20 pt-4">
                      <h3 className="text-lg font-semibold text-center mb-4">Certificate Details</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div className="space-y-2">
                          <div>
                            <span className="opacity-70">Course Name:</span>
                            <div className="font-semibold text-lg">{verificationResult.certificate.courseName}</div>
                          </div>
                          <div>
                            <span className="opacity-70">Student Name:</span>
                            <div className="font-semibold">{verificationResult.certificate.userName}</div>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <div>
                            <span className="opacity-70">Instructor:</span>
                            <div className="font-semibold">{verificationResult.certificate.instructor}</div>
                          </div>
                          <div>
                            <span className="opacity-70">Issued Date:</span>
                            <div className="font-semibold">{verificationResult.certificate.issuedDate}</div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Certificate ID */}
                    <div className="text-center">
                      <div className="bg-muted/20 border border-primary/30 rounded-lg p-4">
                        <span className="text-sm text-muted-foreground">Certificate ID:</span>
                        <div className="font-mono text-lg text-primary mt-1">
                          {verificationResult.certificate.certificateNumber}
                        </div>
                      </div>
                    </div>

                    {/* Status Badge */}
                    <div className="text-center">
                      <span className="px-4 py-2 rounded-full text-sm font-mono bg-green-500/20 text-green-500 border border-green-500/30">
                        ✓ {verificationResult.certificate.status}
                      </span>
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex gap-4 justify-center pt-6 border-t border-primary/20">
                  <Button
                    onClick={() => navigate('/certificates')}
                    className="font-mono"
                  >
                    View All Certificates
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => window.location.reload()}
                    className="font-mono"
                  >
                    Verify Another
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Error Display */}
        {error && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-2xl mx-auto mt-8"
          >
            <Card className="glass-card border-red-500/50">
              <CardContent className="text-center py-8">
                <XCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-red-500 mb-2">Verification Error</h3>
                <p className="text-muted-foreground mb-4">{error}</p>
                <Button onClick={() => window.location.reload()} className="font-mono">
                  Try Again
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default CertificateVerification;
