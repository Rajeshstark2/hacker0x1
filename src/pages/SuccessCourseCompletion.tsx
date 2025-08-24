import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Award, Star as StarIcon, ArrowLeft, Zap, Trophy, Gift, Share2, BookOpen } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { generateAndDownloadCertificate } from '@/utils/certificate';

const SuccessCourseCompletion = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, token, refreshUserData } = useAuth();
  // Accept course info via location.state or query params
  const {
    courseTitle = 'Course',
    hasCertificate = false,
    courseId,
    score = 100,
    cubes = 0,
    xp = 0
  } = location.state || {};
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleRating = (value: number) => setRating(value);
  const handleSubmit = async () => {
    try {
      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user?._id,
          courseId,
          courseTitle,
          rating,
          comment: feedback,
        }),
      });
      if (response.status === 400) {
        const data = await response.json();
        alert(data.message || 'You have already submitted feedback for this course.');
        setSubmitted(true);
        return;
      }
      setSubmitted(true);
    } catch (err) {
      alert('Failed to submit feedback. Please try again.');
    }
  };

  useEffect(() => {
    // Refresh user data after course completion to get updated XP/cubes
    if (user && user._id && typeof refreshUserData === 'function') {
      refreshUserData();
    }
  }, []);

  return (
    <div className="min-h-screen w-full relative flex flex-col items-center justify-center py-0 overflow-hidden">
      {/* Full-page blurred background */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute inset-0 w-full h-full bg-gradient-to-br from-[#10151c] via-[#1a2230] to-[#232b39] opacity-95 backdrop-blur-2xl" />
      </div>
      {/* Animated Confetti */}
      <div className="pointer-events-none fixed inset-0 z-10 w-full h-full">
        {[...Array(40)].map((_, i) => (
          <div
            key={i}
            className="absolute rounded-full opacity-50 animate-bounce"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              width: `${18 + Math.random() * 28}px`,
              height: `${18 + Math.random() * 28}px`,
              background: `hsl(${Math.random() * 360}, 80%, 60%)`,
              animationDuration: `${1.2 + Math.random() * 2.5}s`,
              animationDelay: `${Math.random()}s`,
            }}
          />
        ))}
      </div>
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative fixed inset-0 z-20 flex flex-col items-center justify-center overflow-y-auto max-h-screen hide-scrollbar scroll-smooth pt-16"
      >
        <Card className="p-0 px-2 sm:px-4 md:px-0 text-center shadow-none w-full h-full min-h-screen min-w-full rounded-none flex flex-col items-center justify-center border-0 bg-[rgba(26,26,26,0.6)] backdrop-blur-2xl">
          <CardHeader className="mt-24">
            <div className="flex flex-col items-center gap-4">
              <motion.div
                initial={{ scale: 0.8, rotate: -10 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 200, damping: 10 }}
                className="relative"
              >
                <Trophy className="h-16 w-16 text-yellow-400 animate-bounce drop-shadow-xl mx-auto" />
                <Award className="h-8 w-8 text-green-400 absolute -top-2 -right-2 animate-pulse" />
              </motion.div>
              <CardTitle className="text-4xl font-extrabold text-primary mb-2 drop-shadow">Congratulations!</CardTitle>
              <p className="text-lg text-muted-foreground font-mono">You have successfully completed</p>
              <h2 className="text-2xl md:text-3xl font-bold text-green-400 mb-2 drop-shadow">{courseTitle}</h2>
              <div className="text-xl text-primary font-mono mb-2">You did it! Your dedication and hard work paid off.</div>
              <div className="text-base text-muted-foreground font-mono mb-2">Celebrate, claim your rewards, and help us improve by rating this course!</div>
            </div>
          </CardHeader>
          <CardContent className="space-y-10 w-full flex-1 flex flex-col items-center justify-center">
            {/* Results + Rating Side by Side on Desktop */}
            <div className="w-full flex flex-col md:flex-row gap-8 items-start justify-center">
              {/* Results Summary - compact */}
              <div className="flex flex-col items-center gap-4 md:w-2/3 w-full">
                <div className="w-full flex flex-row gap-3 justify-center">
                  <motion.div
                    initial={{ scale: 0.8 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
                    className="flex-1 bg-[#1a2230] rounded-lg p-3 flex flex-col items-center border border-primary/20 shadow-md min-w-[90px] max-w-[120px]"
                  >
                    <Trophy className="h-7 w-7 text-yellow-400 mb-1 animate-bounce" />
                    <div className="text-xl font-extrabold text-yellow-400 font-mono">{score}%</div>
                    <div className="text-xs text-muted-foreground font-mono">Exam</div>
                  </motion.div>
                  <motion.div
                    initial={{ scale: 0.8 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.3, type: 'spring', stiffness: 200 }}
                    className="flex-1 bg-[#1a2230] rounded-lg p-3 flex flex-col items-center border border-primary/20 shadow-md min-w-[90px] max-w-[120px]"
                  >
                    <Gift className="h-7 w-7 text-green-400 mb-1 animate-bounce" />
                    <div className="text-xl font-extrabold text-green-400 font-mono">+{cubes} <span className='text-xs text-muted-foreground'>/ {user?.cubes || 0} total</span></div>
                    <div className="text-xs text-muted-foreground font-mono">Cubes</div>
                  </motion.div>
                  <motion.div
                    initial={{ scale: 0.8 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.4, type: 'spring', stiffness: 200 }}
                    className="flex-1 bg-[#1a2230] rounded-lg p-3 flex flex-col items-center border border-primary/20 shadow-md min-w-[90px] max-w-[120px]"
                  >
                    <Zap className="h-7 w-7 text-cyan-400 mb-1 animate-bounce" />
                    <div className="text-xl font-extrabold text-cyan-400 font-mono">+{xp} <span className='text-xs text-muted-foreground'>/ {user?.xp || 0} total</span></div>
                    <div className="text-xs text-muted-foreground font-mono">XP</div>
                  </motion.div>
                </div>
                <div className="w-full flex flex-col md:flex-row gap-4 justify-center mt-8">
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.6 }}
                    className="flex-1 bg-gradient-to-r from-yellow-500/10 to-green-500/10 rounded-lg p-4 flex flex-col items-center border border-primary/10 shadow"
                  >
                    <BookOpen className="h-6 w-6 text-yellow-400 mb-1" />
                    <div className="font-mono text-base text-primary mb-1">Keep Learning</div>
                    <div className="text-xs text-muted-foreground mb-2">Explore more courses to boost your skills even further.</div>
                    <Button size="sm" className="font-mono" onClick={() => navigate('/courses')}>Browse Courses</Button>
                  </motion.div>
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.7 }}
                    className="flex-1 bg-gradient-to-r from-blue-500/10 to-green-500/10 rounded-lg p-4 flex flex-col items-center border border-primary/10 shadow"
                  >
                    <Award className="h-6 w-6 text-green-400 mb-1" />
                    <div className="font-mono text-base text-primary mb-1">Claim Your Certificate</div>
                    <div className="text-xs text-muted-foreground mb-2">Download and share your official certificate.</div>
                    <Button
                      size="sm"
                      className="font-mono"
                      onClick={async () => {
                        if (!hasCertificate || !user?._id || !courseId) return;
                        try {
                          // Use backend API to download certificate with smart placeholder replacement
                          const response = await fetch(`/api/certificates/generate-smart/${user._id}/${courseId}`, {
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
                          a.download = `certificate-${courseTitle.replace(/\s+/g, '_')}.pdf`;
                          document.body.appendChild(a);
                          a.click();
                          window.URL.revokeObjectURL(url);
                          document.body.removeChild(a);
                        } catch (err) {
                          console.error('Error downloading certificate:', err);
                          alert('Failed to download certificate.');
                        }
                      }}
                      disabled={!hasCertificate}
                      variant={!hasCertificate ? 'outline' : undefined}
                    >
                      {hasCertificate ? 'Download Certificate' : 'Not Available'}
                    </Button>
                  </motion.div>
                </div>
              </div>
              {/* Rating UI on right side */}
              <div className="flex flex-col items-center gap-4 mb-4 w-full max-w-xs mx-auto bg-[#181f2a] rounded-xl p-6 border border-primary/20 shadow-lg md:mt-0 md:ml-4 md:w-1/3">
                <div className="text-lg font-bold text-primary mb-2">Rate this Course</div>
                <div className="flex gap-2 mb-2">
                  {[1,2,3,4,5].map(star => (
                    <button
                      key={star}
                      onClick={() => handleRating(star)}
                      className={`transition-transform duration-150 ${star <= rating ? 'text-yellow-400 scale-110' : 'text-gray-500 scale-100'} focus:outline-none`}
                      aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
                      style={{ fontSize: 32 }}
                    >
                      <StarIcon className="h-8 w-8" fill={star <= rating ? '#FFD700' : 'none'} />
                    </button>
                  ))}
                </div>
                <textarea
                  className="w-full min-h-[60px] p-2 rounded-lg bg-[#232b39] border border-primary/30 text-white font-mono focus:border-primary focus:outline-none resize-none"
                  placeholder="Share your feedback (optional)"
                  value={feedback}
                  onChange={e => setFeedback(e.target.value)}
                  disabled={submitted}
                />
                <Button
                  className="mt-2 font-mono text-base px-6 py-2 rounded-full bg-gradient-to-r from-yellow-400 to-green-400 text-black shadow-lg hover:from-yellow-500 hover:to-green-500 transition-all"
                  onClick={handleSubmit}
                  disabled={submitted || rating === 0}
                >
                  {submitted ? 'Thank you for your feedback!' : 'Submit Rating'}
                </Button>
                {submitted && (
                  <div className="text-green-400 font-mono mt-2 text-base">We appreciate your feedback!</div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
      {/* Immersive full-page bottom blur */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute bottom-0 left-0 w-full h-2/3 bg-gradient-to-t from-[#232b39] via-[#1a2230] to-transparent opacity-90 backdrop-blur-2xl" />
      </div>
      {/* Immersive left blur (full height) */}
      <div className="fixed left-0 top-0 h-full w-1/2 md:w-32 z-0 pointer-events-none">
        <div className="absolute left-0 top-0 h-full w-full bg-gradient-to-r from-[#232b39] via-transparent to-transparent opacity-80 backdrop-blur-2xl" />
      </div>
      {/* Immersive right blur (full height) */}
      <div className="fixed right-0 top-0 h-full w-1/2 md:w-32 z-0 pointer-events-none">
        <div className="absolute right-0 top-0 h-full w-full bg-gradient-to-l from-[#232b39] via-transparent to-transparent opacity-80 backdrop-blur-2xl" />
      </div>
    </div>
  );
};

export default SuccessCourseCompletion; 