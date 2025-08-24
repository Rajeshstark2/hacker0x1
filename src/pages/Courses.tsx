import { useState, useEffect, useCallback } from 'react';
import {
  MagnifyingGlassIcon as Search,
  FunnelIcon as Filter,
  StarIcon as Star,
  LockClosedIcon as Lock,
  PlayIcon as Play,
  HeartIcon as Heart,
  ClockIcon as Clock,
  UserIcon as User,
  TrophyIcon as Award,
  BoltIcon as Zap,
  ChartBarIcon as BarChart3
} from '@heroicons/react/24/outline';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Progress } from '@/components/ui/progress';
import UnlockModal from '@/components/UnlockModal';
import XpAllocationModal from '@/components/XpAllocationModal';

interface Course {
  _id: string;
  title: string;
  instructor: string;
  description: string;
  duration: string;
  xp: number;
  rating: number;
  reviews: number;
  price: string;
  level: string;
  type: string;
  tags: string[];
  thumbnail: string;
  imageUrl: string;
  isNew: boolean;
  isTrending: boolean;
  certificate: {
    enabled: boolean;
    minScore: number;
  };
  createdAt: string;
  totalUsers?: number;
  avgProgress?: number;
  cubeCost: number;
  sections?: number;
  totalSections?: number;
  totalEnrollments?: number;
  completedEnrollments?: number;
  activeUsers?: number;
}

interface User {
  _id: string;
  name: string;
  username: string;
  email: string;
  role: string;
  profileImage?: string;
  cubes: number;
  unlockedCourses?: string[];
  xp?: number;
  allocatedXp?: number;
}

const Courses = () => {
  const { user, updateCubeBalance, updateUnlockedCourses, refreshUserData, fetchWithAuth } = useAuth();
  const navigate = useNavigate();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [unlockModalOpen, setUnlockModalOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [courseRatings, setCourseRatings] = useState<{ [courseId: string]: { average: number, count: number, ratings: number[] } }>({});
  const [userProgresses, setUserProgresses] = useState<{ [courseId: string]: any }>({});
  const [xpAllocationModalOpen, setXpAllocationModalOpen] = useState(false);
  const [unlockSuccess, setUnlockSuccess] = useState(false);
  const [unlockedCourseName, setUnlockedCourseName] = useState('');
  const [showUnlockToast, setShowUnlockToast] = useState(false);
  const [courseModules, setCourseModules] = useState<{ [courseId: string]: any[] }>({});

  const filters = ['All', 'Free', 'Premium', 'Beginner', 'Advanced', 'Trending', 'New'];
  
  // CubeIcon definition inside the component
  const CubeIcon = ({ className = "", size = 20 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <g filter="url(#glow)">
        <path d="M12 2L21 7V17L12 22L3 17V7L12 2Z" stroke="#94fc13" strokeWidth="2" fill="#2A2E33"/>
        <path d="M12 22V12" stroke="#94fc13" strokeWidth="2"/>
        <path d="M21 7L12 12L3 7" stroke="#94fc13" strokeWidth="2"/>
      </g>
      <defs>
        <filter id="glow" x="-10" y="-10" width="44" height="44" filterUnits="userSpaceOnUse">
          <feDropShadow dx="0" dy="0" stdDeviation="2" floodColor="#94fc13"/>
        </filter>
      </defs>
    </svg>
  );
  
  // Fetch courses with progress statistics
  useEffect(() => {
    const fetchCourses = async () => {
      try {
        setLoading(true);
        const [coursesResponse, statsResponse] = await Promise.all([
          fetchWithAuth('/api/courses'),
          fetchWithAuth('/api/courses/course-stats-detailed')
        ]);
        
        const coursesData = await coursesResponse.json();
        const statsData = await statsResponse.json();
        
        // Merge course data with statistics
        const coursesWithStats = coursesData.map((course: Course) => {
          const stats = statsData.find((stat: any) => stat._id === course._id);
          const totalEnrollments = stats?.totalEnrollments || 0;
          const completedEnrollments = stats?.completedEnrollments || 0;
          return {
            ...course,
            totalEnrollments,
            completedEnrollments,
            activeUsers: totalEnrollments - completedEnrollments,
            avgProgress: stats?.avgScore || 0,
            totalModules: stats?.totalModules || 0
          };
        });
        
        setCourses(coursesWithStats);
      } catch (err) {
        setError('Failed to load courses');
        console.error('Error fetching courses:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchCourses();
  }, [fetchWithAuth]);

  // Only refresh user data once when component mounts
  useEffect(() => {
    if (user?._id) {
      refreshUserData();
    }
  }, []); // Empty dependency array - only run once on mount

  // After fetching courses, fetch ratings for each course
  useEffect(() => {
    if (courses.length) {
      const fetchRatings = async () => {
        const ratingsPromises = courses.map(async course => {
          try {
            const res = await fetchWithAuth(`/api/courses/${course._id}/ratings`);
            const ratings = await res.json();
            return {
              [course._id]: {
                average: ratings.average,
                count: ratings.count,
                ratings: ratings.ratings || []
              }
            };
          } catch (error) {
            console.error(`Error fetching ratings for course ${course._id}:`, error);
            return {
              [course._id]: {
                average: 0,
                count: 0,
                ratings: []
              }
            };
          }
        });
        
        const ratingsResults = await Promise.all(ratingsPromises);
        const combinedRatings = ratingsResults.reduce((acc, rating) => ({ ...acc, ...rating }), {});
        setCourseRatings(combinedRatings);
      };
      
      fetchRatings();
    }
  }, [fetchWithAuth, courses.length]);

  // After fetching courses, fetch user progress for each course
  useEffect(() => {
    if (user && courses.length) {
      const fetchProgress = async () => {
        const progressPromises = courses.map(async course => {
          try {
            const res = await fetchWithAuth(`/api/progress/course/${course._id}/user/${user._id}/overall`);
            const progress = await res.json();
            return {
              [course._id]: progress // store the full progress object
            };
          } catch (error) {
            console.error(`Error fetching progress for course ${course._id}:`, error);
            return {
              [course._id]: { moduleProgress: [] }
            };
          }
        });
        
        const progressResults = await Promise.all(progressPromises);
        const combinedProgress = progressResults.reduce((acc, progress) => ({ ...acc, ...progress }), {});
        setUserProgresses(combinedProgress);
      };
      
      fetchProgress();
    }
  }, [fetchWithAuth, user?._id, courses]);

  // Fetch modules for each course
  useEffect(() => {
    if (courses.length) {
      const fetchModules = async () => {
        const modulesPromises = courses.map(async course => {
          try {
            const res = await fetchWithAuth(`/api/courses/${course._id}/modules`);
            const data = await res.json();
            return { [course._id]: data.modules };
          } catch (err) {
            return { [course._id]: [] };
          }
        });
        const modulesResults = await Promise.all(modulesPromises);
        const combinedModules = modulesResults.reduce((acc, mod) => ({ ...acc, ...mod }), {});
        setCourseModules(combinedModules);
      };
      fetchModules();
    }
  }, [courses, fetchWithAuth]);

  useEffect(() => {
    if (!user) {
      navigate('/login');
    }
  }, [user, navigate]);

  const filteredCourses = courses.filter(course => {
    const matchesSearch = course.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         course.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase())) ||
                         course.instructor.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = selectedFilter === 'All' || 
                         course.price === selectedFilter ||
                         course.level === selectedFilter ||
                         course.type === selectedFilter.toLowerCase() ||
                         (selectedFilter === 'Trending' && course.isTrending) ||
                         (selectedFilter === 'New' && course.isNew);
    return matchesSearch && matchesFilter;
  });

  const toggleFavorite = (courseId: string) => {
    setFavorites(prev => 
      prev.includes(courseId) 
        ? prev.filter(id => id !== courseId)
        : [...prev, courseId]
    );
  };

  const handleStartCourse = async (courseId: string) => {
    if (!user) {
      navigate('/login');
      return;
    }

    try {
      // Track course start
      await fetchWithAuth(`/api/progress/start-course/${courseId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          userId: user._id
        })
      });
      
      // Navigate to course learning page
      navigate(`/course/${courseId}/learn`);
    } catch (err) {
      console.error('Error starting course:', err);
      // Still navigate even if tracking fails
      navigate(`/course/${courseId}/learn`);
    }
  };

  const handleUnlockCourse = async () => {
    if (!user || !selectedCourse) {
      navigate('/login');
      return;
    }
    
    // Check if course is already unlocked
    if (isCourseUnlocked(selectedCourse._id)) {
      alert('This course is already unlocked!');
      setUnlockModalOpen(false);
      setSelectedCourse(null);
      return;
    }
    
    try {
      console.log('Attempting to unlock course:', selectedCourse._id);
      console.log('Current user cubes:', user.cubes);
      console.log('Course cube cost:', selectedCourse.cubeCost);
      
      const res = await fetchWithAuth(`/api/courses/${selectedCourse._id}/unlock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cubes: Number(selectedCourse.cubeCost) })
      });
      
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || 'Failed to unlock course');
      }
      
      const data = await res.json();
      console.log('Unlock response:', data);
      
      updateCubeBalance(data.cubes);
      updateUnlockedCourses(data.unlockedCourses);
      setUnlockModalOpen(false);
      setUnlockedCourseName(selectedCourse.title);
      setUnlockSuccess(true);
      setShowUnlockToast(true);
      setTimeout(() => setShowUnlockToast(false), 3500);
      setSelectedCourse(null);
      
      // Refresh user data to ensure consistency
      await refreshUserData();
      
      // Don't reload the page, just update the state
      setCourses(prevCourses => [...prevCourses]);
    } catch (err: any) {
      console.error('Error unlocking course:', err);
      alert(err.message || 'Failed to unlock course. Please try again.');
    }
  };

  const isCourseUnlocked = (courseId: string) => {
    const course = courses.find(c => c._id === courseId);
    const isUnlocked = user?.unlockedCourses?.includes(courseId) || course?.cubeCost === 0;
    return isUnlocked;
  };

  // Progress calculation logic (copied from CourseLearning)
  const getCourseProgress = (courseId: string) => {
    const modules = courseModules[courseId] || [];
    const courseProgress = userProgresses[courseId];
    const hasModuleProgress = courseProgress && typeof courseProgress === 'object' && Array.isArray(courseProgress.moduleProgress);
    // If backend says 100% or overallProgress is 100, always show 100%
    if (courseProgress && (courseProgress.overallProgress === 100 || (hasModuleProgress && courseProgress.moduleProgress.length > 0 && courseProgress.moduleProgress.every((mp: any) => mp.completed)))) {
      return 100;
    }
    if (!modules.length) return 0;
    let totalUnits = 0;
    let completedUnits = 0;
    modules.forEach((module: any) => {
      if (module.lessons) {
        totalUnits += module.lessons.length;
        const moduleProgress = hasModuleProgress ? courseProgress.moduleProgress.find((mp: any) => (mp.moduleId._id || mp.moduleId) === module._id) : undefined;
        if (moduleProgress) {
          completedUnits += (moduleProgress.lessonProgress || []).filter((lp: any) => lp.completed).length;
        }
      }
    });
    // Add 1 for the exam (assume last module is the exam)
    totalUnits += 1;
    const lastModule = modules[modules.length - 1];
    const lastModuleProgress = hasModuleProgress ? courseProgress.moduleProgress.find((mp: any) => (mp.moduleId._id || mp.moduleId) === lastModule?._id) : undefined;
    const examPassed = lastModuleProgress?.examResult?.passed;
    if (examPassed) completedUnits += 1;
    if (totalUnits === 0) return 0;
    let progress = (completedUnits / totalUnits) * 100;
    const allModulesCompleted = modules.every((m: any) => {
      const mp = hasModuleProgress ? courseProgress.moduleProgress.find((mp: any) => (mp.moduleId._id || mp.moduleId) === m._id) : undefined;
      return mp && mp.completed;
    });
    if (allModulesCompleted && examPassed) progress = 100;
    if (progress > 100) progress = 100;
    return Math.round(progress);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background pt-20 section-transition">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">
            <div className="text-2xl text-primary">Loading courses...</div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background pt-20 section-transition">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">
            <div className="text-xl text-red-400">{error}</div>
            <Button onClick={() => window.location.reload()} className="mt-4">
              Try Again
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pt-20 section-transition">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="text-4xl md:text-6xl font-bold mb-4 section-header">
            Cyber Courses
          </h1>
          <p className="text-xl text-muted-foreground font-mono">
            Master the art of ethical hacking through expert-led courses
          </p>
          {user && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="mt-6 flex justify-center"
            >
              <div className="flex items-center gap-3 md:gap-6 bg-gradient-to-r from-[#2A2E33] to-[#1A1A1A] border border-[#94fc13]/30 rounded-2xl px-3 md:px-6 py-4 shadow-lg backdrop-blur-sm overflow-x-auto">
                {/* User Cubes */}
                <div className="flex items-center gap-2 md:gap-3 flex-shrink-0">
                  <div className="relative">
                    <CubeIcon size={20} className="text-[#94fc13] md:w-6 md:h-6" />
                    <div className="absolute -top-1 -right-1 w-2 h-2 md:w-3 md:h-3 bg-[#94fc13] rounded-full animate-pulse"></div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg md:text-2xl font-bold text-[#94fc13] font-mono">
                      {user.cubes || 0}
                    </div>
                    <div className="text-xs text-gray-400 font-mono uppercase tracking-wider">
                      Cubes
                    </div>
                  </div>
                </div>

                {/* Separator */}
                <div className="w-px h-6 md:h-8 bg-gradient-to-b from-transparent via-[#94fc13]/50 to-transparent flex-shrink-0"></div>
                
                {/* Unlocked Courses */}
                <div className="flex items-center gap-2 md:gap-3 flex-shrink-0">
                  <div className="relative">
                    <svg className="w-5 h-5 md:w-6 md:h-6 text-cyan-400 drop-shadow-[0_0_8px_#00FFFF]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <div className="absolute -top-1 -right-1 w-2 h-2 md:w-3 md:h-3 bg-cyan-400 rounded-full animate-pulse"></div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg md:text-2xl font-bold text-cyan-400 font-mono">
                      {user.unlockedCourses?.length || 0}
                    </div>
                    <div className="text-xs text-gray-400 font-mono uppercase tracking-wider">
                      Unlocked
                    </div>
                  </div>
                </div>

                {/* Separator */}
                <div className="w-px h-6 md:h-8 bg-gradient-to-b from-transparent via-[#94fc13]/50 to-transparent flex-shrink-0"></div>
                
                {/* User Level/Progress */}
                <div className="flex items-center gap-2 md:gap-3 flex-shrink-0">
                  <div className="relative">
                    <svg className="w-5 h-5 md:w-6 md:h-6 text-yellow-400 drop-shadow-[0_0_8px_#FFD700]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                    <div className="absolute -top-1 -right-1 w-2 h-2 md:w-3 md:h-3 bg-yellow-400 rounded-full animate-pulse"></div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg md:text-2xl font-bold text-yellow-400 font-mono">
                      {user.xp || 0}
                    </div>
                    <div className="text-xs text-gray-400 font-mono uppercase tracking-wider">
                      Total XP
                    </div>
                  </div>
                </div>

                {/* Separator */}
                <div className="w-px h-6 md:h-8 bg-gradient-to-b from-transparent via-[#94fc13]/50 to-transparent flex-shrink-0"></div>
                
                {/* XP Obtained */}
                <div className="flex items-center gap-2 md:gap-3 flex-shrink-0">
                  <div className="relative">
                    <svg className="w-5 h-5 md:w-6 md:h-6 text-orange-400 drop-shadow-[0_0_8px_#FF8C00]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                    <div className="absolute -top-1 -right-1 w-2 h-2 md:w-3 md:h-3 bg-orange-400 rounded-full animate-pulse"></div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg md:text-2xl font-bold text-orange-400 font-mono">
                      {user.allocatedXp || 0}
                    </div>
                    <div className="text-xs text-gray-400 font-mono uppercase tracking-wider">
                      XP Obtained
                    </div>
                  </div>
                </div>

                {/* Separator */}
                <div className="w-px h-6 md:h-8 bg-gradient-to-b from-transparent via-[#94fc13]/50 to-transparent flex-shrink-0"></div>
                
                {/* XP Details Button */}
                <button
                  onClick={() => setXpAllocationModalOpen(true)}
                  className="flex items-center gap-1 md:gap-2 px-2 md:px-4 py-2 bg-gradient-to-r from-purple-500/20 to-pink-500/20 border border-purple-500/30 rounded-lg hover:from-purple-500/30 hover:to-pink-500/30 transition-all duration-300 group flex-shrink-0"
                >
                  <BarChart3 className="h-4 w-4 md:h-5 md:w-5 text-purple-400 group-hover:text-purple-300" />
                  <span className="text-purple-400 group-hover:text-purple-300 font-mono text-xs md:text-sm">
                    XP Details
                  </span>
                </button>
              </div>
            </motion.div>
          )}
        </motion.div>

        {/* Search and Filter */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-8 space-y-4"
        >
          {/* Search Bar */}
          <div className="relative max-w-md mx-auto">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <input
              type="text"
              placeholder="Search courses, tags, instructors..."
              className="w-full pl-10 pr-4 py-3 bg-card border border-primary/30 rounded-lg focus:border-primary focus:outline-none font-mono"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Filter Buttons */}
          <div className="flex flex-wrap justify-center gap-2">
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
          </div>
        </motion.div>

        {/* Courses Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredCourses.map((course, index) => (
            <motion.div
              key={course._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ y: -5, scale: 1.02 }}
              className="group cursor-pointer"
              onClick={() => navigate(`/course/${course._id}`)}
            >
              <Card className="flex flex-col h-[500px] max-h-[500px] min-h-[500px] w-full bg-[#10151c] border border-[#232b39] rounded-2xl shadow-lg overflow-hidden relative">
                {/* Favorite Heart */}
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFavorite(course._id);
                  }}
                  className="absolute top-4 right-4 z-10 text-muted-foreground hover:text-red-500 transition-colors"
                >
                  <Heart className={`h-6 w-6 ${favorites.includes(course._id) ? 'fill-red-500 text-red-500' : ''}`} />
                </button>
                {/* Course Image Banner */}
                <div className="w-full h-40 overflow-hidden">
                  <img 
                    src={course.thumbnail || course.imageUrl || '/placeholder.svg'} 
                    alt={course.title}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.src = '/placeholder.svg';
                    }}
                  />
                </div>
                <CardHeader className="pb-2 flex-1">
                  <CardTitle className="text-xl font-bold group-hover:text-primary transition-colors mb-1 truncate">
                      {course.title}
                    </CardTitle>
                  {/* Rating Row */}
                  <div className="flex items-center gap-2 mb-2">
                    <div className="flex">
                      {[1,2,3,4,5].map(i => (
                        <Star
                          key={i}
                          className={`h-4 w-4 ${i <= Math.round(courseRatings[course._id]?.average || 0) ? 'text-yellow-400' : 'text-gray-600'}`}
                          fill={i <= Math.round(courseRatings[course._id]?.average || 0) ? '#FFD700' : 'none'}
                        />
                      ))}
                    </div>
                    <span className="text-sm font-mono text-muted-foreground">
                      {courseRatings[course._id]?.count > 0
                        ? `${(courseRatings[course._id]?.average || 0).toFixed(1)} (${courseRatings[course._id]?.count || 0})`
                        : 'No ratings yet'}
                    </span>
                  </div>
                  {/* Instructor */}
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                    <User className="h-4 w-4" />
                    <span className="font-mono">{course.instructor}</span>
                  </div>
                  {/* Info Row */}
                  <div className="flex flex-wrap gap-2 mb-2">
                    {course.tags.map((tag, tagIndex) => (
                      <span 
                        key={tagIndex}
                        className="px-2 py-1 bg-[#2A2E33] text-[#94fc13] text-xs font-mono rounded shadow"
                      >
                        {tag}
                      </span>
                    ))}
                    {course.level && (
                      <span className="px-2 py-1 bg-[#232b39] text-cyan-400 text-xs font-mono rounded shadow">{course.level}</span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2 mb-2">
                    <span className="px-2 py-1 bg-[#232b39] text-primary text-xs font-mono rounded shadow">{course.sections || course.totalSections || `${course.totalUsers || 0} Sections`}</span>
                    <span className="px-2 py-1 bg-[#232b39] text-yellow-400 text-xs font-mono rounded shadow flex items-center gap-1"><Zap className="h-4 w-4" />+{course.xp}</span>
                    <span className="px-2 py-1 bg-[#232b39] text-cyan-300 text-xs font-mono rounded shadow">{course.duration}</span>
                    </div>
                  <div className="flex flex-wrap gap-2 mb-2">
                    <span className="px-2 py-1 bg-[#232b39] text-green-400 text-xs font-mono rounded shadow">{course.totalEnrollments} Enrolled</span>
                    <span className="px-2 py-1 bg-[#232b39] text-pink-400 text-xs font-mono rounded shadow">{course.activeUsers} Active</span>
                    <span className="px-2 py-1 bg-[#232b39] text-blue-400 text-xs font-mono rounded shadow">{course.completedEnrollments} Completed</span>
                  </div>
                  {course.certificate?.enabled && (
                    <div className="flex items-center gap-2 text-xs text-blue-400 mt-1">
                      <Award className="h-4 w-4" />
                      <span className="font-mono">Certificate (Min: {course.certificate.minScore}%)</span>
                    </div>
                  )}
                </CardHeader>
                <CardContent className="flex flex-col gap-2 mt-auto">
                  {/* Unlock/Progress Area */}
                  {!isCourseUnlocked(course._id) ? (
                    <div className="flex items-center gap-6 mt-auto">
                      <span className="flex items-center bg-[#1a2230] rounded-lg px-4 py-2 font-mono text-base text-white select-none">
                        Unlocks For
                        <span className="flex items-center ml-2 px-2 py-1 rounded transition-transform hover:scale-110 cursor-pointer">
                          <CubeIcon size={18} className="mr-1" />
                          <span className="text-[#94fc13] font-bold">{course.cubeCost}</span>
                        </span>
                      </span>
                      <Button
                        className="border border-[#94fc13] text-[#94fc13] bg-transparent font-mono font-bold px-8 py-2 rounded hover:bg-[#94fc13] hover:text-black transition flex items-center gap-2"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedCourse(course);
                          setUnlockModalOpen(true);
                        }}
                        disabled={user?.cubes < course.cubeCost}
                      >
                        <CubeIcon size={18} />
                        Unlock
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-6 mt-auto">
                      <div className="flex-1">
                        <Progress value={getCourseProgress(course._id)} className="h-3 bg-[#1a2230] rounded-full" />
                        {/* Progress Level Message */}
                        {(getCourseProgress(course._id) !== 100) && (
                          <div className="mt-2 px-3 py-1 rounded-lg bg-[#162a2a] text-blue-400 font-mono text-sm flex items-center gap-2 justify-center">
                            <svg className="h-4 w-4 text-blue-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>
                            In Progress: {getCourseProgress(course._id)}% completed
                          </div>
                        )}
                      </div>
                      {getCourseProgress(course._id) === 100 ? (
                        <div className="px-4 py-2 text-green-400 font-mono text-sm rounded-lg">Completed</div>
                      ) : (
                        <Button 
                          className="bg-[#94fc13] text-black font-mono font-bold px-8 py-2 rounded hover:brightness-110 transition"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStartCourse(course._id);
                          }}
                        >
                          Continue
                        </Button>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* No Results */}
        {filteredCourses.length === 0 && !loading && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-12"
          >
            <p className="text-xl text-muted-foreground font-mono">
              No courses found matching your criteria
            </p>
          </motion.div>
        )}
      </div>
      {/* Unlock Modal */}
      <UnlockModal
        open={unlockModalOpen}
        onClose={() => { setUnlockModalOpen(false); setSelectedCourse(null); }}
        onUnlock={handleUnlockCourse}
        name={selectedCourse?.title || ''}
        cubeCost={selectedCourse?.cubeCost || 0}
      />
      
      {/* XP Allocation Modal */}
      <XpAllocationModal
        isOpen={xpAllocationModalOpen}
        onClose={() => {
          setXpAllocationModalOpen(false);
          refreshUserData();
        }}
      />
      {showUnlockToast && (
        <div className="fixed inset-0 z-50 flex items-end justify-center pointer-events-none">
          <div className="mb-8 pointer-events-auto">
            <div className="relative bg-white/10 backdrop-blur-lg border border-[#94fc13] rounded-xl shadow-lg px-6 py-4 flex items-center gap-4 min-w-[280px] max-w-xs animate-fade-in-up">
              <svg className="h-8 w-8 text-[#94fc13] flex-shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div className="flex-1">
                <div className="text-lg font-bold text-[#94fc13] font-mono leading-tight">Course Unlocked!</div>
                <div className="text-sm text-white font-mono">{unlockedCourseName}</div>
              </div>
              <button
                className="ml-2 text-gray-400 hover:text-white text-xl font-bold bg-transparent border-none cursor-pointer"
                onClick={() => setShowUnlockToast(false)}
                aria-label="Close"
              >
                ×
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Courses;
