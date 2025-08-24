import { motion } from 'framer-motion';
import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  UsersIcon as Users,
  BookOpenIcon as BookOpen,
  TrophyIcon as Award,
  ArrowTrendingUpIcon as TrendingUp,
  ClockIcon as Clock,
  CheckCircleIcon as CheckCircle
} from '@heroicons/react/24/outline';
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
        <h1 className="text-3xl font-bold section-header mb-6">Admin Dashboard</h1>
        <div className="text-center text-cyan-400 font-mono">Loading dashboard statistics...</div>
      </motion.div>
    );
  }

  if (error) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <h1 className="text-3xl font-bold section-header mb-6">Admin Dashboard</h1>
        <div className="text-center text-red-400 font-mono">{error}</div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="space-y-8"
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold section-header mb-2">Admin Dashboard</h1>
          <p className="text-gray-400">Monitor and manage your platform</p>
        </div>
        <div className="text-sm text-gray-500">
          Last updated: {new Date().toLocaleTimeString()}
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-[#2A2A2A] to-[#1F1F1F] p-6 rounded-xl border border-[#94fc13]/20 shadow-xl hover:shadow-2xl transition-all duration-300 hover:border-[#94fc13]/40 group">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-gray-400 text-sm mb-1">Total Users</div>
              <div className="text-3xl font-bold text-[#94fc13] font-identity-secondary">{stats?.totalUsers || 0}</div>
            </div>
            <div className="p-3 bg-[#94fc13]/10 rounded-lg group-hover:bg-[#94fc13]/20 transition-colors">
              <Users className="h-8 w-8 text-[#94fc13]" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-[#2A2A2A] to-[#1F1F1F] p-6 rounded-xl border border-[#94fc13]/20 shadow-xl hover:shadow-2xl transition-all duration-300 hover:border-[#94fc13]/40 group">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-gray-400 text-sm mb-1">Total Courses</div>
              <div className="text-3xl font-bold text-[#94fc13] font-identity-secondary">{stats?.totalCourses || 0}</div>
            </div>
            <div className="p-3 bg-[#94fc13]/10 rounded-lg group-hover:bg-[#94fc13]/20 transition-colors">
              <BookOpen className="h-8 w-8 text-[#94fc13]" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-[#2A2A2A] to-[#1F1F1F] p-6 rounded-xl border border-[#94fc13]/20 shadow-xl hover:shadow-2xl transition-all duration-300 hover:border-[#94fc13]/40 group">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-gray-400 text-sm mb-1">Course Enrollments</div>
              <div className="text-3xl font-bold text-[#94fc13] font-identity-secondary">{stats?.totalProgress || 0}</div>
            </div>
            <div className="p-3 bg-[#94fc13]/10 rounded-lg group-hover:bg-[#94fc13]/20 transition-colors">
              <TrendingUp className="h-8 w-8 text-[#94fc13]" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-[#2A2A2A] to-[#1F1F1F] p-6 rounded-xl border border-[#94fc13]/20 shadow-xl hover:shadow-2xl transition-all duration-300 hover:border-[#94fc13]/40 group">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-gray-400 text-sm mb-1">Completed Courses</div>
              <div className="text-3xl font-bold text-[#94fc13] font-identity-secondary">{stats?.completedCourses || 0}</div>
            </div>
            <div className="p-3 bg-[#94fc13]/10 rounded-lg group-hover:bg-[#94fc13]/20 transition-colors">
              <CheckCircle className="h-8 w-8 text-[#94fc13]" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-[#2A2A2A] to-[#1F1F1F] p-6 rounded-xl border border-[#94fc13]/20 shadow-xl hover:shadow-2xl transition-all duration-300 hover:border-[#94fc13]/40 group">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-gray-400 text-sm mb-1">Recent Activity</div>
              <div className="text-3xl font-bold text-[#94fc13] font-identity-secondary">24h</div>
            </div>
            <div className="p-3 bg-[#94fc13]/10 rounded-lg group-hover:bg-[#94fc13]/20 transition-colors">
              <Clock className="h-8 w-8 text-[#94fc13]" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-[#2A2A2A] to-[#1F1F1F] p-6 rounded-xl border border-[#94fc13]/20 shadow-xl hover:shadow-2xl transition-all duration-300 hover:border-[#94fc13]/40 group">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-gray-400 text-sm mb-1">Avg Progress</div>
              <div className="text-3xl font-bold text-[#94fc13] font-identity-secondary">{stats?.avgProgress || 0}%</div>
            </div>
            <div className="p-3 bg-[#94fc13]/10 rounded-lg group-hover:bg-[#94fc13]/20 transition-colors">
              <Award className="h-8 w-8 text-[#94fc13]" />
            </div>
          </div>
        </div>
      </div>

      {/* Platform Overview */}
      <div className="bg-gradient-to-br from-[#2A2A2A] to-[#1F1F1F] rounded-xl p-8 border border-[#94fc13]/20 shadow-xl">
        <h2 className="text-2xl font-bold section-header text-[#94fc13] mb-6">Platform Overview</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-300 mb-3">Course Completion Rate</h3>
            <div className="w-full bg-[#1A1A1A] rounded-full h-3 overflow-hidden">
              <div
                className="bg-gradient-to-r from-[#94fc13] to-[#7dd10f] h-3 rounded-full transition-all duration-500 shadow-lg"
                style={{
                  width: `${stats?.totalProgress && stats?.completedCourses ?
                    Math.round((stats.completedCourses / stats.totalProgress) * 100) : 0}%`
                }}
              ></div>
            </div>
            <div className="text-sm text-gray-400 mt-2">
              {stats?.completedCourses || 0} of {stats?.totalProgress || 0} enrollments completed
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-300 mb-3">Average Course Progress</h3>
            <div className="w-full bg-[#1A1A1A] rounded-full h-3 overflow-hidden">
              <div
                className="bg-gradient-to-r from-[#94fc13] to-[#7dd10f] h-3 rounded-full transition-all duration-500 shadow-lg"
                style={{ width: `${stats?.avgProgress || 0}%` }}
              ></div>
            </div>
            <div className="text-sm text-gray-400 mt-2">
              {stats?.avgProgress || 0}% average progress across all courses
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-gradient-to-br from-[#2A2A2A] to-[#1F1F1F] rounded-xl p-8 border border-[#94fc13]/20 shadow-xl">
        <h2 className="text-2xl font-bold section-header text-[#94fc13] mb-6">Quick Actions</h2>
        <div className="flex flex-wrap gap-4">
          <button
            className="bg-gradient-to-r from-[#94fc13] to-[#7dd10f] text-black px-6 py-3 rounded-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105 flex items-center gap-2"
            onClick={() => navigate('/admin/course-analytics')}
          >
            📊 Course Analytics
          </button>
          <button
            className="bg-gradient-to-r from-[#2A2A2A] to-[#1F1F1F] border border-[#94fc13]/30 text-[#94fc13] px-6 py-3 rounded-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105 hover:border-[#94fc13]/50 flex items-center gap-2"
            onClick={() => navigate('/admin/users')}
          >
            👥 Manage Users
          </button>
          <button
            className="bg-gradient-to-r from-[#2A2A2A] to-[#1F1F1F] border border-[#94fc13]/30 text-[#94fc13] px-6 py-3 rounded-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105 hover:border-[#94fc13]/50 flex items-center gap-2"
            onClick={() => navigate('/admin/courses')}
          >
            📚 Manage Courses
          </button>
        </div>
      </div>
    </motion.div>
  );
} 