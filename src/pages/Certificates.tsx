import { useState, useEffect } from 'react';
import { Download, Share2, Search, Award, CheckCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';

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

const Certificates = () => {
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [selectedCertificate, setSelectedCertificate] = useState<number | null>(null);
  const [certificates, setCertificates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { user, token } = useAuth();

  useEffect(() => {
    if (!user?._id) return;
    setLoading(true);
    fetch(`/api/certificates/user/${user._id}`, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    })
      .then(res => res.json())
      .then(data => {
        setCertificates(data.certificates || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [user?._id, token]);

  const filters = ['All', 'Completed', 'In Progress', 'Web Security', 'Malware Analysis', 'Network Security'];

  const filteredCertificates = certificates.filter(cert => {
    if (selectedFilter === 'All') return true;
    if (selectedFilter === 'Completed') return cert.status === 'completed' || cert.status === 'Completed';
    if (selectedFilter === 'In Progress') return cert.status === 'in-progress' || cert.status === 'In Progress';
    return cert.category === selectedFilter || cert.courseId?.category === selectedFilter;
  });

  // Update the generateCertificateUrl function to use the backend base URL
  const BACKEND_BASE_URL = 'http://localhost:5000'; // Change for production as needed

  const generateCertificateUrl = (certId: number, fileName: string) => {
    return `${BACKEND_BASE_URL}/uploads/certificates/${encodeURIComponent(fileName)}`;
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
          <h1 className="text-4xl md:text-6xl font-bold mb-4">
            <span className="text-white drop-shadow-[0_0_8px_rgba(0,255,65,0.8)]">Certificates</span>
          </h1>
          <p className="text-xl text-muted-foreground font-mono">
            Your cybersecurity achievements and credentials
          </p>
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
        ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCertificates.map((certificate, index) => (
            <motion.div
              key={certificate.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ y: -5 }}
              className="group cursor-pointer"
              onClick={() => setSelectedCertificate(certificate.id)}
            >
              <Card className="glass-card border-primary/20 hover:border-primary/60 transition-all duration-500">
                <CardHeader className="text-center">
                  <div className="mx-auto mb-4">
                    {certificate.status === 'completed' ? (
                      <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center">
                        <CheckCircle className="h-8 w-8 text-primary" />
                      </div>
                    ) : (
                      <div className="w-16 h-16 bg-yellow-500/20 rounded-full flex items-center justify-center">
                        <Award className="h-8 w-8 text-yellow-500" />
                      </div>
                    )}
                  </div>
                  <CardTitle className="text-lg group-hover:text-primary transition-colors">
                    {certificate.title}
                  </CardTitle>
                  <p className="text-sm text-muted-foreground font-mono">
                    {certificate.course}
                  </p>
                </CardHeader>

                <CardContent className="space-y-4">
                  {/* Status Badge */}
                  <div className="text-center">
                    <span className={`px-3 py-1 rounded-full text-xs font-mono ${
                      certificate.status === 'completed' 
                        ? 'bg-green-500/20 text-green-500 border border-green-500/30'
                        : 'bg-yellow-500/20 text-yellow-500 border border-yellow-500/30'
                    }`}>
                      {certificate.status === 'completed' ? 'Completed' : 'In Progress'}
                    </span>
                  </div>

                  {/* Certificate Info */}
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Instructor:</span>
                      <span className="font-mono">{certificate.instructor}</span>
                    </div>
                    {certificate.completedDate && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Completed:</span>
                        <span className="font-mono">{certificate.completedDate}</span>
                      </div>
                    )}
                    {certificate.score && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Score:</span>
                        <span className="font-mono text-primary">{certificate.score}%</span>
                      </div>
                    )}
                  </div>

                  {/* Skills */}
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Skills Acquired:</p>
                    <div className="flex flex-wrap gap-1">
                      {certificate.skills.map((skill, skillIndex) => (
                        <span 
                          key={skillIndex}
                          className="px-2 py-1 bg-muted text-muted-foreground text-xs font-mono rounded"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  {certificate.status === 'completed' && (
                    <div className="flex gap-2">
                      <Button size="sm" className="flex-1 font-mono">
                        <Download className="h-4 w-4 mr-2" />
                        Download
                      </Button>
                      <Button size="sm" variant="outline">
                        <Share2 className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                  {certificate.status === 'in-progress' && (
                    <div className="flex gap-2">
                      <Button size="sm" className="flex-1 font-mono" disabled>
                        <Download className="h-4 w-4 mr-2" />
                        Not Available
                      </Button>
                    </div>
                  )}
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
              {(() => {
                const cert = certificates.find(c => c.id === selectedCertificate);
                if (!cert) return null;

                return (
                  <div className="text-center space-y-6">
                    {/* Certificate Header */}
                    <div className="border-b border-primary/20 pb-6">
                      <h2 className="text-3xl font-bold text-primary mb-2">Certificate of Achievement</h2>
                      <p className="text-lg text-muted-foreground font-mono">Hacker0x1 Academy</p>
                    </div>

                    {/* Certificate Content */}
                    <div className="space-y-4">
                      <p className="text-lg">This certifies that</p>
                      <h3 className="text-2xl font-bold text-primary">John Doe</h3>
                      <p className="text-lg">has successfully completed</p>
                      <h4 className="text-xl font-bold">{cert.title}</h4>
                      <p className="text-muted-foreground">from the course "{cert.course}"</p>
                      
                      {cert.completedDate && (
                        <p className="text-sm text-muted-foreground">
                          Completed on {cert.completedDate}
                        </p>
                      )}

                      {cert.score && (
                        <p className="text-lg">
                          with a score of <span className="text-primary font-bold">{cert.score}%</span>
                        </p>
                      )}
                    </div>

                    {/* QR Code */}
                    <div className="flex justify-center">
                      <QRCodePlaceholder 
                        value={generateCertificateUrl(cert.id, cert.fileName)} 
                        size={120}
                      />
                    </div>

                    {/* Verification URL */}
                    <p className="text-xs text-muted-foreground font-mono break-all">
                      Verify at: {generateCertificateUrl(cert.id, cert.fileName)}
                    </p>

                    {/* Action Buttons */}
                    <div className="flex gap-4 justify-center pt-6 border-t border-primary/20">
                      <Button>
                        <Download className="h-4 w-4 mr-2" />
                        Download PDF
                      </Button>
                      <Button variant="outline">
                        <Share2 className="h-4 w-4 mr-2" />
                        Share
                      </Button>
                      <Button variant="outline" onClick={() => setSelectedCertificate(null)}>
                        Close
                      </Button>
                    </div>
                  </div>
                );
              })()}
            </motion.div>
          </motion.div>
        )}

        {/* Verification Tool */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mt-12"
        >
          <Card className="glass-card border-primary/20 max-w-md mx-auto">
            <CardHeader className="text-center">
              <CardTitle className="text-primary">Verify Certificate</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <input
                  type="text"
                  placeholder="Enter certificate ID..."
                  className="w-full pl-10 pr-4 py-3 bg-card border border-primary/30 rounded-lg focus:border-primary focus:outline-none font-mono"
                />
              </div>
              <Button className="w-full font-mono">
                Verify Certificate
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
};

export default Certificates;
