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
    <div className="min-h-screen bg-[#181f2a] p-6 relative">
      <h2 className="text-3xl font-bold text-green-400 mb-6 font-mono text-center">Course Feedback & Ratings</h2>
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
        <div className="bg-[#232b39] border border-green-400 rounded-xl p-4 flex flex-col items-center shadow min-w-[180px]">
          <div className="text-xs text-gray-400">Average Rating</div>
          <div className="flex items-center gap-1 text-2xl font-bold text-yellow-400">
            {avgRating}
            <Star className="w-6 h-6 text-yellow-400 fill-yellow-400" />
          </div>
        </div>
        <div className="bg-[#232b39] border border-cyan-400 rounded-xl p-4 flex flex-col items-center shadow min-w-[180px]">
          <div className="text-xs text-gray-400">Total Feedbacks</div>
          <div className="text-2xl font-bold text-cyan-400">{filtered.length}</div>
        </div>
        <div className="flex flex-col items-center">
          <label className="text-xs text-gray-400 mb-1">Filter by Course</label>
          <select value={filterCourse} onChange={e => setFilterCourse(e.target.value)} className="bg-black border border-green-400 rounded px-3 py-2 text-green-400 font-mono">
            <option value="All">All Courses</option>
            {courses.map(c => (
              <option key={c._id} value={c._id}>{c.title}</option>
            ))}
          </select>
        </div>
        <button onClick={fetchFeedbacks} className="ml-4 px-4 py-2 bg-green-700 text-white rounded-lg font-mono shadow hover:bg-green-600">Refresh</button>
      </div>
      <div className="bg-[#232b39] border border-green-700 rounded-lg shadow-lg p-4">
        {loading ? (
          <div className="text-cyan-400 font-mono">Loading...</div>
        ) : error ? (
          <div className="text-red-400 font-mono">{error}</div>
        ) : !Array.isArray(filtered) || filtered.length === 0 ? (
          <div className="text-gray-400 font-mono">No feedback found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full font-mono text-white">
              <thead>
                <tr className="bg-[#181f2a] text-green-400">
                  <th className="px-4 py-2">User</th>
                  <th className="px-4 py-2">Course</th>
                  <th className="px-4 py-2">Rating</th>
                  <th className="px-4 py-2">Feedback</th>
                  <th className="px-4 py-2">Date</th>
                </tr>
              </thead>
              <tbody>
                {Array.isArray(filtered) && filtered.map(fb => (
                  <tr key={fb._id} className="hover:bg-[#181f2a]">
                    <td className="px-4 py-2 flex items-center gap-2">
                      {fb.userId?.profileImage && /[\u{1F300}-\u{1FAFF}]/u.test(fb.userId.profileImage) ? (
                        <span className="text-xl">{fb.userId.profileImage}</span>
                      ) : fb.userId?.profileImage ? (
                        <img src={fb.userId.profileImage} alt="profile" className="w-6 h-6 rounded-full border border-cyan-400" />
                      ) : null}
                      {fb.userId?.name || fb.userId?.username || fb.userName || fb.username}
                    </td>
                    <td className="px-4 py-2">{fb.courseId?.title || fb.courseTitle}</td>
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-1">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className={`w-4 h-4 ${i < fb.rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-600'}`} />
                        ))}
                        <span className="ml-1 text-yellow-300 font-bold">{fb.rating}</span>
                      </div>
                    </td>
                    <td className="px-4 py-2 text-gray-300 max-w-xs truncate" title={fb.comment || fb.feedback}>{fb.comment || fb.feedback}</td>
                    <td className="px-4 py-2 text-xs text-gray-400">{new Date(fb.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
