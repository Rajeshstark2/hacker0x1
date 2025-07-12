// Course Analytics Page - Detailed analytics for a selected course or all courses.
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Progress } from '../../components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Button } from '../../components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { saveAs } from 'file-saver';
import { Download, Filter, TrendingUp, Users, Award, Clock, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

// Type definitions
interface UserProgress {
  userId: string;
  courseId: string;
  moduleId: string;
  completed: boolean;
  score: number;
  attempts: number;
  lastAttempted: string;
  lessonProgress: Array<{
    lessonIndex: number;
    completed: boolean;
    completedAt?: string;
  }>;
}

interface ProcessedUserProgress {
  userId: string;
  userName: string;
  modules: UserProgress[];
  completed: boolean;
  overallProgress: number;
  lastActivity: string | null;
}

interface CourseStats {
  _id: string;
  title: string;
  instructor: string;
  type: string;
  level: string;
  price: number;
  cubeCost: number;
  totalEnrollments: number;
  completedEnrollments: number;
  completionRate: number;
  totalModules: number;
  avgScore: number;
  isActive: boolean;
  createdAt: string;
}

interface Course {
  _id: string;
  title: string;
  instructor: string;
  type: string;
  level: string;
  price: number;
  cubeCost: number;
  isActive: boolean;
  createdAt: string;
}

interface Module {
  _id: string;
  title: string;
  type: string;
  order: number;
}

const CourseAnalytics = () => {
  const { courseId } = useParams();
  const { fetchWithAuth } = useAuth();
  const [course, setCourse] = useState<Course | null>(null);
  const [stats, setStats] = useState<CourseStats | null>(null);
  const [userProgress, setUserProgress] = useState<ProcessedUserProgress[]>([]);
  const [allStats, setAllStats] = useState<CourseStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modules, setModules] = useState<Module[]>([]);
  
  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('enrollments');
  const [filterStatus, setFilterStatus] = useState('all');

  // Add certificate analytics state
  const [certificateStats, setCertificateStats] = useState<any>(null);

  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(true);
      setError('');
      try {
        console.log('Starting analytics fetch for courseId:', courseId);
        
        if (courseId) {
          // Fetch course details
          console.log('Fetching course details...');
          const courseRes = await fetchWithAuth(`/api/courses/${courseId}`);
          console.log('Course response status:', courseRes.status);
          if (!courseRes.ok) {
            const errorText = await courseRes.text();
            console.error('Course fetch error:', errorText);
            throw new Error(`Failed to fetch course details: ${courseRes.status} ${errorText}`);
          }
          const courseData = await courseRes.json();
          console.log('Course data:', courseData);
          setCourse(courseData);
          
          // Fetch stats for this specific course
          console.log('Fetching course stats...');
          const statsRes = await fetchWithAuth(`/api/courses/course-stats-detailed`);
          console.log('Stats response status:', statsRes.status);
          if (!statsRes.ok) {
            const errorText = await statsRes.text();
            console.error('Stats fetch error:', errorText);
            throw new Error(`Failed to fetch course stats: ${statsRes.status} ${errorText}`);
          }
          const statsData = await statsRes.json();
          console.log('Stats data:', statsData);
          const courseStats = statsData.find((s: CourseStats) => String(s._id) === String(courseId));
          console.log('Found course stats:', courseStats);
          setStats(courseStats);
          
          // Fetch user progress for this course
          console.log('Fetching user progress...');
          const progressRes = await fetch(`/api/progress/course/${courseId}/all`);
          console.log('Progress response status:', progressRes.status);
          if (!progressRes.ok) {
            const errorText = await progressRes.text();
            console.error('Progress fetch error:', errorText);
            throw new Error(`Failed to fetch user progress: ${progressRes.status} ${errorText}`);
          }
          const progressData = await progressRes.json();
          console.log('Progress data:', progressData);
          
          // Process user progress data to get user names and overall progress
          const processedProgress = await processUserProgress(progressData, courseId);
          console.log('Processed progress:', processedProgress);
          setUserProgress(processedProgress);
          
          // Fetch modules for this course
          console.log('Fetching modules...');
          const modulesRes = await fetch(`/api/modules/course/${courseId}`);
          console.log('Modules response status:', modulesRes.status);
          if (!modulesRes.ok) {
            const errorText = await modulesRes.text();
            console.error('Modules fetch error:', errorText);
            throw new Error(`Failed to fetch modules: ${modulesRes.status} ${errorText}`);
          }
          const modulesData = await modulesRes.json();
          console.log('Modules data:', modulesData);
          setModules(modulesData);

          // Fetch certificate analytics for this course
          const certRes = await fetchWithAuth(`/api/certificates/analytics/${courseId}`);
          if (certRes.ok) {
            const certData = await certRes.json();
            setCertificateStats(certData);
          }
        } else {
          // Fetch all course stats
          console.log('Fetching all course stats...');
          const statsRes = await fetchWithAuth(`/api/courses/course-stats-detailed`);
          console.log('All stats response status:', statsRes.status);
          if (!statsRes.ok) {
            const errorText = await statsRes.text();
            console.error('All stats fetch error:', errorText);
            throw new Error(`Failed to fetch course stats: ${statsRes.status} ${errorText}`);
          }
          const statsData = await statsRes.json();
          console.log('All stats data:', statsData);
          setAllStats(statsData);
        }
        
        console.log('Analytics fetch completed successfully');
      } catch (err) {
        console.error('Analytics fetch error:', err);
        if (err instanceof TypeError && err.message.includes('fetch')) {
          setError('Network error: Please check if the backend server is running');
        } else {
          setError(err instanceof Error ? err.message : 'Failed to load analytics');
        }
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, [courseId, fetchWithAuth]);

  // Helper function to process user progress data
  const processUserProgress = async (progressData: UserProgress[], courseId: string): Promise<ProcessedUserProgress[]> => {
    try {
      // Get unique user IDs from progress data
      const userIds = [...new Set(progressData.map(p => p.userId))];
      
      // Fetch user details for all users
      const userDetails = await Promise.all(
        userIds.map(async (userId) => {
          try {
            const userRes = await fetch(`/api/users/${userId}`);
            if (userRes.ok) {
              const userData = await userRes.json();
              return { userId, userName: userData.name || userData.username || 'Unknown User' };
            }
            return { userId, userName: 'Unknown User' };
          } catch (err) {
            console.warn(`Failed to fetch user details for ${userId}:`, err);
            return { userId, userName: 'Unknown User' };
          }
        })
      );
      
      // Create a map of user details
      const userMap: Record<string, string> = {};
      userDetails.forEach(user => {
        userMap[user.userId] = user.userName;
      });
      
      // Group progress by user and calculate overall progress
      const userProgressMap: Record<string, ProcessedUserProgress> = {};
      progressData.forEach(progress => {
        const userId = progress.userId;
        if (!userProgressMap[userId]) {
          userProgressMap[userId] = {
            userId,
            userName: userMap[userId] || 'Unknown User',
            modules: [],
            completed: false,
            overallProgress: 0,
            lastActivity: null
          };
        }
        
        userProgressMap[userId].modules.push(progress);
        if (progress.lastAttempted && (!userProgressMap[userId].lastActivity || progress.lastAttempted > userProgressMap[userId].lastActivity)) {
          userProgressMap[userId].lastActivity = progress.lastAttempted;
        }
      });
      
      // Calculate overall progress for each user
      Object.values(userProgressMap).forEach(user => {
        const totalModules = user.modules.length;
        const completedModules = user.modules.filter(m => m.completed).length;
        user.overallProgress = totalModules > 0 ? Math.round((completedModules / totalModules) * 100) : 0;
        user.completed = user.overallProgress === 100;
      });
      
      return Object.values(userProgressMap);
    } catch (err) {
      console.error('Error processing user progress:', err);
      return [];
    }
  };

  // Filter and sort functions
  const filteredStats = allStats.filter(course => {
    const matchesSearch = course.title?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || 
      (filterStatus === 'active' && (Number(course.totalEnrollments) || 0) > (Number(course.completedEnrollments) || 0)) ||
      (filterStatus === 'completed' && (Number(course.completedEnrollments) || 0) > 0);
    return matchesSearch && matchesStatus;
  });

  const sortedStats = [...filteredStats].sort((a, b) => {
    switch (sortBy) {
      case 'enrollments':
        return (Number(b.totalEnrollments) || 0) - (Number(a.totalEnrollments) || 0);
      case 'completion':
        return (Number(b.completedEnrollments) || 0) - (Number(a.completedEnrollments) || 0);
      case 'progress':
        return (Number(b.avgScore) || 0) - (Number(a.avgScore) || 0);
      case 'name':
        return (a.title || '').localeCompare(b.title || '');
      default:
        return 0;
    }
  });

  // Calculate totals safely
  const totalEnrollments = Number(allStats.reduce((sum, c) => sum + (Number(c.totalEnrollments) || 0), 0));
  const totalCompleted = Number(allStats.reduce((sum, c) => sum + (Number(c.completedEnrollments) || 0), 0));
  const totalActive = totalEnrollments - totalCompleted;
  const completionRate = totalEnrollments > 0 ? Math.round((totalCompleted / totalEnrollments) * 100) : 0;

  // CSV Export logic
  const handleExportCSV = () => {
    const header = ['Title', 'Enrolled', 'Completed', 'Active', 'Avg Progress', 'Total Modules', 'Completion Rate'];
    const rows = sortedStats.map(c => {
      const enrolled = Number(c.totalEnrollments) || 0;
      const completed = Number(c.completedEnrollments) || 0;
      const active = enrolled - completed;
      const avgProgress = Number(c.avgScore) || 0;
      const modules = Number(c.totalModules) || 0;
      const courseCompletionRate = enrolled > 0 ? Math.round((completed / enrolled) * 100) : 0;
      return [
        `"${c.title?.replace(/"/g, '""') || ''}"`,
        enrolled,
        completed,
        active,
        avgProgress,
        modules,
        courseCompletionRate
      ].join(',');
    });
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    saveAs(blob, 'course-analytics.csv');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-400 mx-auto mb-4"></div>
          <p className="text-cyan-400 font-mono">Loading analytics...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="text-red-400 text-6xl mb-4">⚠️</div>
          <p className="text-red-400 font-mono text-xl">{error}</p>
          <div className="mt-4 space-y-2">
            <Button 
              onClick={() => window.location.reload()} 
              className="bg-cyan-600 hover:bg-cyan-700 mr-2"
            >
              Retry
            </Button>
            <Button 
              onClick={async () => {
                try {
                  const testRes = await fetch('/api/test', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ test: 'data' })
                  });
                  const testData = await testRes.json();
                  alert(`Backend test: ${testData.message}`);
                } catch (err) {
                  alert(`Backend test failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
                }
              }}
              className="bg-yellow-600 hover:bg-yellow-700"
            >
              Test Backend
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // General dashboard for all courses
  if (!courseId) {
    return (
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-cyan-400 to-green-400 bg-clip-text text-transparent">
              Course Analytics Dashboard
            </h1>
            <p className="text-gray-400 mt-2">Comprehensive overview of all course performance metrics</p>
          </div>
          <div className="flex gap-3">
            <Button onClick={handleExportCSV} className="bg-cyan-600 hover:bg-cyan-700">
              <Download className="w-4 h-4 mr-2" />
              Export CSV
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="bg-gradient-to-br from-cyan-900/50 to-cyan-800/30 border-cyan-500/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-cyan-300">Total Enrollments</p>
                  <p className="text-3xl font-bold text-cyan-400">{totalEnrollments.toLocaleString()}</p>
                </div>
                <Users className="h-8 w-8 text-cyan-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-900/50 to-green-800/30 border-green-500/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-green-300">Completed Courses</p>
                  <p className="text-3xl font-bold text-green-400">{totalCompleted.toLocaleString()}</p>
                </div>
                <Award className="h-8 w-8 text-green-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-pink-900/50 to-pink-800/30 border-pink-500/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-pink-300">Active Learners</p>
                  <p className="text-3xl font-bold text-pink-400">{totalActive.toLocaleString()}</p>
                </div>
                <Clock className="h-8 w-8 text-pink-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-yellow-900/50 to-yellow-800/30 border-yellow-500/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-yellow-300">Completion Rate</p>
                  <p className="text-3xl font-bold text-yellow-400">{completionRate}%</p>
                </div>
                <TrendingUp className="h-8 w-8 text-yellow-400" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="bg-gray-900/50 border-gray-700">
          <CardHeader>
            <CardTitle className="text-xl text-white flex items-center gap-2">
              <Filter className="w-5 h-5" />
              Filters & Search
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="search" className="text-gray-300">Search Courses</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    id="search"
                    placeholder="Search by course name..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 bg-gray-800 border-gray-600 text-white"
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label className="text-gray-300">Sort By</Label>
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="bg-gray-800 border-gray-600 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-600">
                    <SelectItem value="enrollments">Most Enrolled</SelectItem>
                    <SelectItem value="completion">Most Completed</SelectItem>
                    <SelectItem value="progress">Highest Progress</SelectItem>
                    <SelectItem value="name">Alphabetical</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-gray-300">Filter Status</Label>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="bg-gray-800 border-gray-600 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-800 border-gray-600">
                    <SelectItem value="all">All Courses</SelectItem>
                    <SelectItem value="active">Active Courses</SelectItem>
                    <SelectItem value="completed">Completed Courses</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Courses Table */}
        <Card className="bg-gray-900/50 border-gray-700">
          <CardHeader>
            <CardTitle className="text-xl text-white">
              Courses Overview ({sortedStats.length} courses)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-700">
                    <th className="text-left p-4 text-cyan-400 font-semibold">Course Title</th>
                    <th className="text-center p-4 text-cyan-400 font-semibold">Enrolled</th>
                    <th className="text-center p-4 text-cyan-400 font-semibold">Completed</th>
                    <th className="text-center p-4 text-cyan-400 font-semibold">Active</th>
                    <th className="text-center p-4 text-cyan-400 font-semibold">Progress</th>
                    <th className="text-center p-4 text-cyan-400 font-semibold">Modules</th>
                    <th className="text-center p-4 text-cyan-400 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedStats.map((course, index) => {
                    const enrolled = Number(course.totalEnrollments) || 0;
                    const completed = Number(course.completedEnrollments) || 0;
                    const active = enrolled - completed;
                    const avgProgress = Number(course.avgScore) || 0;
                    const modules = Number(course.totalModules) || 0;
                    const courseCompletionRate = enrolled > 0 ? Math.round((completed / enrolled) * 100) : 0;

                    return (
                      <tr key={index} className="border-b border-gray-800 hover:bg-gray-800/50 transition-colors">
                        <td className="p-4">
                          <div>
                            <p className="font-semibold text-white">{course.title || 'Untitled Course'}</p>
                            <p className="text-xs text-gray-400">ID: {course._id}</p>
                          </div>
                        </td>
                        <td className="p-4 text-center">
                          <Badge variant="secondary" className="bg-cyan-900 text-cyan-300">
                            {enrolled.toLocaleString()}
                          </Badge>
                        </td>
                        <td className="p-4 text-center">
                          <Badge variant="secondary" className="bg-green-900 text-green-300">
                            {completed.toLocaleString()}
                          </Badge>
                        </td>
                        <td className="p-4 text-center">
                          <Badge variant="secondary" className="bg-pink-900 text-pink-300">
                            {active.toLocaleString()}
                          </Badge>
                        </td>
                        <td className="p-4 text-center">
                          <div className="flex items-center gap-2">
                            <Progress value={avgProgress} className="w-20 h-2" />
                            <span className="text-yellow-400 font-semibold text-xs">{avgProgress}%</span>
                          </div>
                        </td>
                        <td className="p-4 text-center">
                          <Badge variant="secondary" className="bg-blue-900 text-blue-300">
                            {modules}
                          </Badge>
                        </td>
                        <td className="p-4 text-center">
                          <Badge 
                            variant="secondary" 
                            className={
                              courseCompletionRate >= 80 ? 'bg-green-900 text-green-300' :
                              courseCompletionRate >= 50 ? 'bg-yellow-900 text-yellow-300' :
                              'bg-red-900 text-red-300'
                            }
                          >
                            {courseCompletionRate}%
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {sortedStats.length === 0 && (
                <div className="text-center py-8 text-gray-400">
                  No courses found matching your criteria
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Per-course analytics
  const safeStats = {
    totalEnrollments: Number(stats?.totalEnrollments) || 0,
    completedEnrollments: Number(stats?.completedEnrollments) || 0,
    avgScore: Number(stats?.avgScore) || 0,
    totalModules: Number(stats?.totalModules) || 0
  };

  const activeEnrollments = safeStats.totalEnrollments - safeStats.completedEnrollments;
  const courseCompletionRate = safeStats.totalEnrollments > 0 ? 
    Math.round((safeStats.completedEnrollments / safeStats.totalEnrollments) * 100) : 0;

  // If no stats are available, show a message
  if (!stats && courseId) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="text-yellow-400 text-6xl mb-4">📊</div>
          <p className="text-yellow-400 font-mono text-xl">No analytics data available for this course</p>
          <Button 
            onClick={() => window.location.reload()} 
            className="mt-4 bg-cyan-600 hover:bg-cyan-700"
          >
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-cyan-400 to-green-400 bg-clip-text text-transparent">
            Course Analytics
          </h1>
          <p className="text-gray-400 mt-2">
            Detailed performance metrics for {course?.title || 'this course'}
          </p>
        </div>
        <Button onClick={handleExportCSV} className="bg-cyan-600 hover:bg-cyan-700">
          <Download className="w-4 h-4 mr-2" />
          Export Data
        </Button>
      </div>

      {course && (
        <>
          {/* Course Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="bg-gradient-to-br from-cyan-900/50 to-cyan-800/30 border-cyan-500/20">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-cyan-300">Total Enrollments</p>
                    <p className="text-3xl font-bold text-cyan-400">{safeStats.totalEnrollments.toLocaleString()}</p>
                  </div>
                  <Users className="h-8 w-8 text-cyan-400" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-green-900/50 to-green-800/30 border-green-500/20">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-green-300">Completed</p>
                    <p className="text-3xl font-bold text-green-400">{safeStats.completedEnrollments.toLocaleString()}</p>
                  </div>
                  <Award className="h-8 w-8 text-green-400" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-pink-900/50 to-pink-800/30 border-pink-500/20">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-pink-300">Active Learners</p>
                    <p className="text-3xl font-bold text-pink-400">{activeEnrollments.toLocaleString()}</p>
                  </div>
                  <Clock className="h-8 w-8 text-pink-400" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-yellow-900/50 to-yellow-800/30 border-yellow-500/20">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-yellow-300">Avg Progress</p>
                    <p className="text-3xl font-bold text-yellow-400">{safeStats.avgScore}%</p>
                  </div>
                  <TrendingUp className="h-8 w-8 text-yellow-400" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Modules List */}
          <Card className="bg-gray-900/50 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white">Modules</CardTitle>
            </CardHeader>
            <CardContent>
              {modules.length > 0 ? (
                <ul className="list-disc pl-6 space-y-1">
                  {modules.map((mod, idx) => (
                    <li key={mod._id || idx} className="text-gray-300">{mod.title}</li>
                  ))}
                </ul>
              ) : (
                <div className="text-gray-400">No modules found for this course.</div>
              )}
            </CardContent>
          </Card>

          {/* Detailed Analytics Tabs */}
          <Tabs defaultValue="overview" className="space-y-6">
            <TabsList className="grid w-full grid-cols-3 bg-gray-900">
              <TabsTrigger value="overview" className="data-[state=active]:bg-cyan-600">Overview</TabsTrigger>
              <TabsTrigger value="progress" className="data-[state=active]:bg-cyan-600">User Progress</TabsTrigger>
              <TabsTrigger value="details" className="data-[state=active]:bg-cyan-600">Details</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="bg-gray-900/50 border-gray-700">
                  <CardHeader>
                    <CardTitle className="text-white">Completion Rate</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-center">
                      <div className="text-4xl font-bold text-cyan-400 mb-2">{courseCompletionRate}%</div>
                      <Progress value={courseCompletionRate} className="w-full h-3" />
                      <p className="text-sm text-gray-400 mt-2">
                        {safeStats.completedEnrollments} of {safeStats.totalEnrollments} students completed
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-gray-900/50 border-gray-700">
                  <CardHeader>
                    <CardTitle className="text-white">Course Information</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex justify-between">
                      <span className="text-gray-300">Course Title:</span>
                      <span className="text-white font-semibold">{course.title}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-300">Total Modules:</span>
                      <Badge variant="secondary" className="bg-blue-900 text-blue-300">
                        {safeStats.totalModules}
                      </Badge>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-300">Course ID:</span>
                      <span className="text-gray-400 text-sm font-mono">{course._id}</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="progress" className="space-y-6">
              <Card className="bg-gray-900/50 border-gray-700">
                <CardHeader>
                  <CardTitle className="text-white">User Progress Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-gray-700">
                          <th className="text-left p-4 text-cyan-400 font-semibold">User</th>
                          <th className="text-center p-4 text-cyan-400 font-semibold">Progress</th>
                          <th className="text-center p-4 text-cyan-400 font-semibold">Status</th>
                          <th className="text-center p-4 text-cyan-400 font-semibold">Last Activity</th>
                        </tr>
                      </thead>
                      <tbody>
                        {userProgress && userProgress.length > 0 ? userProgress.map((user, index) => (
                          <tr key={index} className="border-b border-gray-800 hover:bg-gray-800/50 transition-colors">
                            <td className="p-4">
                              <div>
                                <p className="font-semibold text-white">{user.userName || 'Unknown User'}</p>
                                <p className="text-xs text-gray-400">ID: {user.userId}</p>
                              </div>
                            </td>
                            <td className="p-4 text-center">
                              <div className="flex items-center gap-2">
                                <Progress value={user.overallProgress || 0} className="w-20 h-2" />
                                <span className="text-yellow-400 font-semibold text-xs">{user.overallProgress || 0}%</span>
                              </div>
                            </td>
                            <td className="p-4 text-center">
                              <Badge 
                                variant="secondary" 
                                className={user.completed ? 'bg-green-900 text-green-300' : 'bg-yellow-900 text-yellow-300'}
                              >
                                {user.completed ? 'Completed' : 'In Progress'}
                              </Badge>
                            </td>
                            <td className="p-4 text-center text-gray-400 text-xs">
                              {user.lastActivity ? new Date(user.lastActivity).toLocaleDateString() : 'N/A'}
                            </td>
                          </tr>
                        )) : (
                          <tr>
                            <td colSpan={4} className="text-center py-8 text-gray-400">
                              No users enrolled in this course
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="details" className="space-y-6">
              <Card className="bg-gray-900/50 border-gray-700">
                <CardHeader>
                  <CardTitle className="text-white">Detailed Course Statistics</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold text-cyan-400">Enrollment Metrics</h3>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-gray-300">Total Enrollments:</span>
                          <span className="text-white font-semibold">{safeStats.totalEnrollments}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-300">Completed:</span>
                          <span className="text-green-400 font-semibold">{safeStats.completedEnrollments}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-300">Active:</span>
                          <span className="text-pink-400 font-semibold">{activeEnrollments}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-300">Completion Rate:</span>
                          <span className="text-yellow-400 font-semibold">{courseCompletionRate}%</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold text-cyan-400">Performance Metrics</h3>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-gray-300">Average Progress:</span>
                          <span className="text-white font-semibold">{safeStats.avgScore}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-300">Total Modules:</span>
                          <span className="text-blue-400 font-semibold">{safeStats.totalModules}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-300">Course ID:</span>
                          <span className="text-gray-400 text-sm font-mono">{course._id}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Add certificate analytics cards and table */}
          {courseId && certificateStats && (
            <div className="mt-8">
              <h2 className="text-2xl font-bold text-cyan-400 mb-4 flex items-center gap-2">
                <Award className="inline-block h-7 w-7 text-cyan-400" /> Certificate Analytics
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
                <Card className="bg-gradient-to-br from-cyan-900/50 to-cyan-800/30 border-cyan-500/20">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-cyan-300">Total Certificates</p>
                        <p className="text-3xl font-bold text-cyan-400">{certificateStats.total}</p>
                      </div>
                      <Award className="h-8 w-8 text-cyan-400" />
                    </div>
                  </CardContent>
                </Card>
                <Card className="bg-gradient-to-br from-green-900/50 to-green-800/30 border-green-500/20">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-green-300">Today</p>
                        <p className="text-3xl font-bold text-green-400">{certificateStats.today}</p>
                      </div>
                      <Clock className="h-8 w-8 text-green-400" />
                    </div>
                  </CardContent>
                </Card>
                <Card className="bg-gradient-to-br from-blue-900/50 to-blue-800/30 border-blue-500/20">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-blue-300">This Week</p>
                        <p className="text-3xl font-bold text-blue-400">{certificateStats.thisWeek}</p>
                      </div>
                      <TrendingUp className="h-8 w-8 text-blue-400" />
                    </div>
                  </CardContent>
                </Card>
                <Card className="bg-gradient-to-br from-yellow-900/50 to-yellow-800/30 border-yellow-500/20">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-yellow-300">This Month</p>
                        <p className="text-3xl font-bold text-yellow-400">{certificateStats.thisMonth}</p>
                      </div>
                      <Award className="h-8 w-8 text-yellow-400" />
                    </div>
                  </CardContent>
                </Card>
              </div>
              {/* Table of users who received certificates */}
              <div className="overflow-x-auto bg-[#181f2a] rounded-lg shadow-lg p-4 border border-cyan-400">
                <h3 className="text-lg font-semibold text-cyan-300 mb-2">Recent Certificate Recipients</h3>
                <table className="min-w-full font-mono text-white">
                  <thead>
                    <tr className="bg-[#232b39] text-cyan-400">
                      <th className="px-4 py-2 text-left">User</th>
                      <th className="px-4 py-2 text-left">Username</th>
                      <th className="px-4 py-2 text-left">Email</th>
                      <th className="px-4 py-2 text-left">Certificate ID</th>
                      <th className="px-4 py-2 text-left">Issued Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {certificateStats.users.map((user: any) => (
                      <tr key={user.certificateId} className="border-b border-gray-700">
                        <td className="px-4 py-2">{user.name}</td>
                        <td className="px-4 py-2">{user.username}</td>
                        <td className="px-4 py-2">{user.email}</td>
                        <td className="px-4 py-2">{user.certificateId}</td>
                        <td className="px-4 py-2">{new Date(user.issuedDate).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default CourseAnalytics; 