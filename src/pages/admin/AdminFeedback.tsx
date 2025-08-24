import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Star } from 'lucide-react';

export default function AdminFeedback() {
  const [feedbacks, setFeedbacks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterCourse, setFilterCourse] = useState('All');
  const [courses, setCourses] = useState<any[]>([]);
  const { fetchWithAuth } = useAuth();

  const fetchFeedbacks = async () => {
    setLoading(true);
    try {
      const [fbRes, courseRes] = await Promise.all([
        fetchWithAuth('/api/feedback').then(res => res.json()),
        fetchWithAuth('/api/courses').then(res => res.json())
      ]);
      // fbRes.feedback is the array if paginated, else fallback
      setFeedbacks(Array.isArray(fbRes.feedback) ? fbRes.feedback : (Array.isArray(fbRes) ? fbRes : []));
      setCourses(Array.isArray(courseRes) ? courseRes : []);
      setError('');
    } catch {
      setError('Failed to load feedback');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeedbacks();
  }, [fetchWithAuth]);

  const filtered = Array.isArray(feedbacks)
    ? (filterCourse === 'All'
        ? feedbacks
        : feedbacks.filter(fb => (fb.courseId?._id || fb.courseId) === filterCourse))
    : [];

  const avgRating = filtered.length
    ? (filtered.reduce((sum, f) => sum + (f.rating || 0), 0) / filtered.length).toFixed(2)
    : 0;

  return (
    <div className="min-h-screen p-6 relative">
      <h2 className="text-3xl font-bold text-cyber-green mb-6 font-mono text-center">📊 Course Feedback & Ratings</h2>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div className="bg-[#2C2C2C] border border-cyber-green/30 rounded-xl p-4 flex flex-col items-center shadow min-w-[180px]">
          <div className="text-xs text-gray-400">Average Rating</div>
          <div className="flex items-center gap-1 text-2xl font-bold text-yellow-400">
            {avgRating}
            <Star className="w-6 h-6 text-yellow-400 fill-yellow-400" />
          </div>
        </div>
        <div className="bg-[#2C2C2C] border border-cyber-green/30 rounded-xl p-4 flex flex-col items-center shadow min-w-[180px]">
          <div className="text-xs text-gray-400">Total Feedbacks</div>
          <div className="text-2xl font-bold text-cyan-400">{filtered.length}</div>
        </div>
        <div className="flex flex-col items-center">
          <label className="text-xs text-gray-400 mb-1">Filter by Course</label>
          <select value={filterCourse} onChange={e => setFilterCourse(e.target.value)} className="bg-[#1A1A1A] border border-cyber-green/50 rounded-lg px-3 py-2 text-cyber-green font-mono">
            <option value="All">All Courses</option>
            {courses.map(c => (
              <option key={c._id} value={c._id}>{c.title}</option>
            ))}
          </select>
        </div>
        <button onClick={fetchFeedbacks} className="ml-4 px-4 py-2 bg-cyber-green text-black rounded-lg font-mono shadow hover:bg-cyber-green/80 transition-colors">Refresh</button>
      </div>
      <div className="bg-[#2C2C2C] border border-cyber-green/30 rounded-xl shadow-lg p-4">
        {loading ? (
          <div className="text-cyber-green font-mono py-8 text-center">Loading feedback...</div>
        ) : error ? (
          <div className="text-red-400 font-mono bg-red-500/10 border border-red-500/30 rounded-lg p-3">{error}</div>
        ) : !Array.isArray(filtered) || filtered.length === 0 ? (
          <div className="text-gray-400 font-mono">No feedback found.</div>
        ) : (
          <div className="overflow-x-auto">
            <div className="min-w-[700px]">
              <table className="w-full font-mono text-white">
              <thead>
                <tr className="bg-[#181f2a] text-cyber-green">
                  <th className="px-4 py-3 text-left">User</th>
                  <th className="px-4 py-3 text-left">Course</th>
                  <th className="px-4 py-3 text-center">Rating</th>
                  <th className="px-4 py-3 text-left">Feedback</th>
                  <th className="px-4 py-3 text-center">Date</th>
                </tr>
              </thead>
              <tbody>
                {Array.isArray(filtered) && filtered.map(fb => (
                  <tr key={fb._id} className="border-b border-[#2a3441] hover:bg-[#2a3441] transition-colors">
                    <td className="px-4 py-3 flex items-center gap-2">
                      {fb.userId?.profileImage && /[\u{1F300}-\u{1FAFF}]/u.test(fb.userId.profileImage) ? (
                        <span className="text-xl">{fb.userId.profileImage}</span>
                      ) : fb.userId?.profileImage ? (
                        <img src={fb.userId.profileImage} alt="profile" className="w-6 h-6 rounded-full border border-cyber-green" />
                      ) : null}
                      <span className="font-medium text-cyber-green">{fb.userId?.name || fb.userId?.username || fb.userName || fb.username}</span>
                    </td>
                    <td className="px-4 py-3">{fb.courseId?.title || fb.courseTitle}</td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className={`w-4 h-4 ${i < fb.rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-600'}`} />
                        ))}
                        <span className="ml-1 text-yellow-300 font-bold">{fb.rating}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-300 max-w-xs truncate" title={fb.comment || fb.feedback}>{fb.comment || fb.feedback}</td>
                    <td className="px-4 py-3 text-center text-xs text-gray-400">{new Date(fb.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
