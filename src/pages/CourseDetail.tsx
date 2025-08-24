import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeftIcon as ArrowLeft,
  PlayIcon as Play,
  LockClosedIcon as Lock,
  ClockIcon as Clock,
  UserIcon as User,
  TrophyIcon as Award,
  CheckCircleIcon as CheckCircle,
  ArrowDownTrayIcon as Download,
  StarIcon as Star
} from '@heroicons/react/24/outline';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { generateAndDownloadCertificate } from '@/utils/certificate';
import UnlockModal from '@/components/UnlockModal';

interface Course {
  _id: string;
  title: string;
  instructor: string;
  description: string;
  duration: string;
  xp: number;
  price: string;
  level: string;
  type: string;
  tags: string[];
  thumbnail: string;
  imageUrl: string;
  cubeCost: number;
  certificate: {
    enabled: boolean;
    minScore: number;
  };
}

interface Module {
  _id: string;
  title: string;
  description: string;
  completed: boolean;
}

interface CourseProgress {
  enrolled: boolean;
  completed: boolean;
  completionPercentage: number;
  modules: Module[];
  certificateAvailable: boolean;
}

const CourseDetail = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const { toast } = useToast();

  const [course, setCourse] = useState<Course | null>(null);
  const [progress, setProgress] = useState<CourseProgress | null>(null);
  const [loading, setLoading] = useState(true);
  const [showUnlockModal, setShowUnlockModal] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (courseId) {
      fetchCourseDetails();
      if (user) {
        fetchCourseProgress();
      }
    }
  }, [courseId, user]);

  const fetchCourseDetails = async () => {
    try {
      const response = await fetch(`/api/courses/${courseId}`);
      if (response.ok) {
        const data = await response.json();
        setCourse(data);
      } else {
        throw new Error('Course not found');
      }
    } catch (error) {
      console.error('Error fetching course:', error);
      toast({
        title: "Error",
        description: "Failed to load course details",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchCourseProgress = async () => {
    try {
      const response = await fetch(`/api/progress/course/${courseId}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setProgress(data);
      }
    } catch (error) {
      console.error('Error fetching progress:', error);
    }
  };

  const handleEnrollCourse = () => {
    if (course?.price === 'Premium' || course?.cubeCost > 0) {
      setShowUnlockModal(true);
    } else {
      enrollInCourse();
    }
  };

  const enrollInCourse = async () => {
    try {
      const response = await fetch(`/api/progress/enroll`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          courseId: course?._id
        })
      });

      if (response.ok) {
        toast({
          title: "Success",
          description: "Successfully enrolled in course",
        });
        fetchCourseProgress(); // Refresh progress
      } else {
        throw new Error('Failed to enroll');
      }
    } catch (error) {
      console.error('Error enrolling in course:', error);
      toast({
        title: "Error",
        description: "Failed to enroll in course",
        variant: "destructive",
      });
    }
  };

  const startCourse = () => {
    navigate(`/course/${courseId}/learn`);
  };

  const downloadCertificate = async () => {
    if (!user || !course) return;
    try {
      setDownloading(true);
      
      // Use backend API to generate certificate with smart placeholder replacement
      const response = await fetch(`/api/certificates/generate-smart/${user._id}/${course._id}`, {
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
      a.download = `certificate-${course.title.replace(/\s+/g, '_')}.pdf`;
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
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background pt-20 flex items-center justify-center">
        <div className="text-primary font-mono">Loading course details...</div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-background pt-20 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Course Not Found</h2>
          <Button 
            onClick={() => navigate('/courses')}
            className="bg-primary text-black font-mono font-bold hover:bg-primary/90"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Courses
          </Button>
        </div>
      </div>
    );
  }

  const getActionButton = () => {
    if (!user) {
      return (
        <Button onClick={() => navigate('/login')} className="w-full bg-primary text-black font-mono font-bold hover:bg-primary/90">
          Login to Enroll
        </Button>
      );
    }

    if (!progress?.enrolled) {
      return (
        <Button onClick={handleEnrollCourse} className="w-full bg-primary text-black font-mono font-bold hover:bg-primary/90">
          {course.price === 'Premium' || course.cubeCost > 0 ? (
            <>
              <Lock className="h-4 w-4 mr-2" />
              Unlock Course {course.cubeCost > 0 ? `(${course.cubeCost} cubes)` : '(Premium)'}
            </>
          ) : (
            <>
              <Play className="h-4 w-4 mr-2" />
              Enroll for Free
            </>
          )}
        </Button>
      );
    }

    if (progress.completed) {
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-center gap-2 text-green-500 font-semibold">
            <CheckCircle className="h-5 w-5" />
            Course Completed (100%)
          </div>
          <div className="flex gap-2">
            <Button onClick={startCourse} className="flex-1 bg-primary text-black font-mono font-bold hover:bg-primary/90">
              <Play className="h-4 w-4 mr-2" />
              Review Course
            </Button>
            {course.certificate?.enabled && (
              <Button 
                onClick={downloadCertificate} 
                disabled={downloading}
                className="flex-1 bg-primary text-black font-mono font-bold hover:bg-primary/90"
              >
                <Download className="h-4 w-4 mr-2" />
                {downloading ? 'Downloading...' : 'Download Certificate'}
              </Button>
            )}
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        <div className="text-center">
          <div className="text-sm text-muted-foreground mb-2">Progress</div>
          <Progress value={progress.completionPercentage} className="mb-2" />
          <div className="text-sm font-mono">{progress.completionPercentage}% Complete</div>
        </div>
        <Button onClick={startCourse} className="w-full bg-primary text-black font-mono font-bold hover:bg-primary/90">
          <Play className="h-4 w-4 mr-2" />
          Continue Learning
        </Button>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background pt-20">
      <div className="container mx-auto px-4 py-8">
        {/* Back Button */}
        <Button 
          onClick={() => navigate('/courses')}
          className="mb-6 bg-primary text-black font-mono font-bold hover:bg-primary/90"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Courses
        </Button>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Hero Section */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="relative overflow-hidden rounded-lg"
            >
              <img
                src={course.imageUrl || course.thumbnail || '/placeholder.svg'}
                alt={course.title}
                className="w-full h-64 object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
              <div className="absolute bottom-6 left-6 text-white">
                <h1 className="text-3xl font-bold mb-2">{course.title}</h1>
                <p className="text-lg opacity-90">by {course.instructor}</p>
              </div>
            </motion.div>

            {/* Course Info */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <Card className="glass-card border-primary/20">
                <CardHeader>
                  <CardTitle>Course Overview</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-muted-foreground leading-relaxed">
                    {course.description}
                  </p>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center">
                      <Clock className="h-5 w-5 mx-auto mb-1 text-primary" />
                      <div className="text-sm font-semibold">{course.duration}</div>
                      <div className="text-xs text-muted-foreground">Duration</div>
                    </div>
                    <div className="text-center">
                      <User className="h-5 w-5 mx-auto mb-1 text-primary" />
                      <div className="text-sm font-semibold">{course.level}</div>
                      <div className="text-xs text-muted-foreground">Level</div>
                    </div>
                    <div className="text-center">
                      <Award className="h-5 w-5 mx-auto mb-1 text-primary" />
                      <div className="text-sm font-semibold">{course.xp} XP</div>
                      <div className="text-xs text-muted-foreground">Experience</div>
                    </div>
                    <div className="text-center">
                      <Award className="h-5 w-5 mx-auto mb-1 text-primary" />
                      <div className="text-sm font-semibold">
                        {course.certificate?.enabled ? 'Yes' : 'No'}
                      </div>
                      <div className="text-xs text-muted-foreground">Certificate</div>
                    </div>
                  </div>

                  {/* Tags */}
                  <div>
                    <h4 className="font-semibold mb-2">Skills You'll Learn</h4>
                    <div className="flex flex-wrap gap-2">
                      {course.tags.map((tag, index) => (
                        <span
                          key={index}
                          className="px-3 py-1 bg-primary/10 text-primary text-sm rounded-full border border-primary/20"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Modules Preview */}
            {progress?.modules && progress.modules.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <Card className="glass-card border-primary/20">
                  <CardHeader>
                    <CardTitle>Course Modules</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {progress.modules.map((module, index) => (
                        <div
                          key={module._id}
                          className="flex items-center gap-3 p-3 rounded-lg border border-primary/10 hover:border-primary/20 transition-colors"
                        >
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                            module.completed 
                              ? 'bg-green-500 text-white' 
                              : 'bg-muted text-muted-foreground'
                          }`}>
                            {module.completed ? (
                              <CheckCircle className="h-4 w-4" />
                            ) : (
                              <span className="text-sm font-semibold">{index + 1}</span>
                            )}
                          </div>
                          <div className="flex-1">
                            <h4 className="font-semibold">{module.title}</h4>
                            <p className="text-sm text-muted-foreground">{module.description}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Enrollment Card */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
            >
              <Card className="glass-card border-primary/20 sticky top-24">
                <CardContent className="p-6 space-y-4">
                  <div className="text-center">
                    <div className="text-3xl font-bold text-primary mb-1">
                      {course.price === 'Free' ? 'Free' : course.price}
                    </div>
                    {course.cubeCost > 0 && (
                      <div className="text-sm text-muted-foreground">
                        {course.cubeCost} cubes required
                      </div>
                    )}
                  </div>

                  {getActionButton()}

                  <div className="border-t border-primary/20 pt-4 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Type:</span>
                      <span className="font-semibold">{course.type}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Level:</span>
                      <span className="font-semibold">{course.level}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">XP Reward:</span>
                      <span className="font-semibold">{course.xp} XP</span>
                    </div>
                    {course.certificate?.enabled && (
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Certificate:</span>
                        <span className="font-semibold text-green-500">Available</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Unlock Modal */}
      {showUnlockModal && course && (
        <UnlockModal
          open={showUnlockModal}
          onClose={() => setShowUnlockModal(false)}
          name={course.title}
          cubeCost={course.cubeCost}
          onUnlock={() => {
            setShowUnlockModal(false);
            fetchCourseProgress();
          }}
        />
      )}
    </div>
  );
};

export default CourseDetail;
