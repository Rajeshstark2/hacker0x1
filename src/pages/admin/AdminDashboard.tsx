import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Users, BookOpen, Award, TrendingUp, Clock, CheckCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface PlatformStats {
  totalCourses: number;
  totalUsers: number;
  totalProgress: number;
  completedCourses: number;
  recentActivity: number;
  avgProgress: number;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { fetchWithAuth } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        const response = await fetchWithAuth('/api/admin/platform-stats');
        const data = await response.json();
        setStats(data);
      } catch (err) {
        setError('Failed to load dashboard statistics');
        console.error('Error fetching stats:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [fetchWithAuth]);

  if (loading) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <h1 className="text-3xl font-bold text-[#39ff14] mb-6">Admin Dashboard</h1>
        <div className="text-center text-cyan-400 font-mono">Loading dashboard statistics...</div>
      </motion.div>
    );
  }

  if (error) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <h1 className="text-3xl font-bold text-[#39ff14] mb-6">Admin Dashboard</h1>
        <div className="text-center text-red-400 font-mono">{error}</div>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <h1 className="text-3xl font-bold text-[#39ff14] mb-6">Admin Dashboard</h1>
      
      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        <div className="bg-[#232b39] p-6 rounded-lg border-l-4 border-[#39ff14] shadow-lg">
          <div className="flex items-center gap-3">
            <Users className="h-6 w-6 text-[#39ff14]" />
            <div>
              <div className="text-cyan-400 font-mono text-sm">Total Users</div>
              <div className="text-2xl text-[#39ff14] font-bold">{stats?.totalUsers || 0}</div>
            </div>
          </div>
        </div>
        
        <div className="bg-[#232b39] p-6 rounded-lg border-l-4 border-cyan-400 shadow-lg">
          <div className="flex items-center gap-3">
            <BookOpen className="h-6 w-6 text-cyan-400" />
            <div>
              <div className="text-green-400 font-mono text-sm">Total Courses</div>
              <div className="text-2xl text-cyan-400 font-bold">{stats?.totalCourses || 0}</div>
            </div>
          </div>
        </div>
        
        <div className="bg-[#232b39] p-6 rounded-lg border-l-4 border-[#39ff14] shadow-lg">
          <div className="flex items-center gap-3">
            <TrendingUp className="h-6 w-6 text-[#39ff14]" />
            <div>
              <div className="text-cyan-400 font-mono text-sm">Course Enrollments</div>
              <div className="text-2xl text-[#39ff14] font-bold">{stats?.totalProgress || 0}</div>
            </div>
          </div>
        </div>
        
        <div className="bg-[#232b39] p-6 rounded-lg border-l-4 border-cyan-400 shadow-lg">
          <div className="flex items-center gap-3">
            <CheckCircle className="h-6 w-6 text-cyan-400" />
            <div>
              <div className="text-green-400 font-mono text-sm">Completed Courses</div>
              <div className="text-2xl text-cyan-400 font-bold">{stats?.completedCourses || 0}</div>
            </div>
          </div>
        </div>
        
        <div className="bg-[#232b39] p-6 rounded-lg border-l-4 border-[#39ff14] shadow-lg">
          <div className="flex items-center gap-3">
            <Clock className="h-6 w-6 text-[#39ff14]" />
            <div>
              <div className="text-cyan-400 font-mono text-sm">Recent Activity (7d)</div>
              <div className="text-2xl text-[#39ff14] font-bold">{stats?.recentActivity || 0}</div>
            </div>
          </div>
        </div>
        
        <div className="bg-[#232b39] p-6 rounded-lg border-l-4 border-cyan-400 shadow-lg">
          <div className="flex items-center gap-3">
            <Award className="h-6 w-6 text-cyan-400" />
            <div>
              <div className="text-green-400 font-mono text-sm">Avg Progress</div>
              <div className="text-2xl text-cyan-400 font-bold">{stats?.avgProgress || 0}%</div>
            </div>
          </div>
        </div>
      </div>

      {/* Progress Overview */}
      <div className="bg-[#181f2a] rounded-lg p-6 border border-cyan-400">
        <h2 className="text-xl font-bold text-[#39ff14] mb-4">Platform Overview</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h3 className="text-cyan-400 font-mono mb-2">Course Completion Rate</h3>
            <div className="w-full bg-[#232b39] rounded-full h-4">
              <div 
                className="bg-[#39ff14] h-4 rounded-full transition-all duration-300"
                style={{ 
                  width: `${stats?.totalProgress && stats?.completedCourses ? 
                    Math.round((stats.completedCourses / stats.totalProgress) * 100) : 0}%` 
                }}
              ></div>
            </div>
            <div className="text-sm text-muted-foreground mt-1">
              {stats?.completedCourses || 0} of {stats?.totalProgress || 0} enrollments completed
            </div>
          </div>
          
          <div>
            <h3 className="text-cyan-400 font-mono mb-2">Average Course Progress</h3>
            <div className="w-full bg-[#232b39] rounded-full h-4">
              <div 
                className="bg-cyan-400 h-4 rounded-full transition-all duration-300"
                style={{ width: `${stats?.avgProgress || 0}%` }}
              ></div>
            </div>
            <div className="text-sm text-muted-foreground mt-1">
              {stats?.avgProgress || 0}% average progress across all courses
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 mt-8">
        <button
          className="bg-cyan-400 text-black px-6 py-3 rounded-lg font-mono font-bold shadow-lg hover:bg-cyan-300 transition"
          onClick={() => navigate('/admin/course-analytics')}
        >
          📊 Course Analytics
        </button>
      </div>
    </motion.div>
  );
} 