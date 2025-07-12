import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useForm } from 'react-hook-form';
import { Plus, Edit, Trash2, Search, Filter } from 'lucide-react';
import RichTextEditor from '../../components/RichTextEditor';
import { useNavigate } from 'react-router-dom';

const initialForm = {
  title: '',
  instructor: '',
  description: '',
  duration: '',
  xp: 0,
  price: 'Free',
  level: '',
  type: 'beginner',
  tags: '',
  thumbnail: '',
  imageUrl: '',
  certificate: {
    enabled: false,
    minScore: 70,
    templatePath: '',
    driveUrl: ''
  },
  isNew: false,
  isTrending: false,
  cubeCost: 0
};

export default function AdminCourses() {
  const [courses, setCourses] = useState([]);
  const [courseStats, setCourseStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [sort, setSort] = useState('title');
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm({
    defaultValues: {
      title: '',
      instructor: '',
      description: '',
      duration: '',
      xp: 0,
      price: 'Free',
      type: 'beginner',
      level: '',
      tags: '',
      thumbnail: '',
      imageUrl: '',
      certificate: {
        enabled: false,
        minScore: 70,
        templatePath: '',
        driveUrl: ''
      },
      isNew: false,
      isTrending: false,
      cubeCost: 0
    }
  });

  const certificateEnabled = watch('certificate.enabled');
  const { fetchWithAuth } = useAuth();
  const navigate = useNavigate();

  // Fetch courses and statistics
  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetchWithAuth('/api/admin/courses'),
      fetchWithAuth('/api/courses/course-stats-detailed')
    ])
      .then(async ([coursesRes, statsRes]) => {
        const coursesData = await coursesRes.json();
        const statsData = await statsRes.json();
        setCourses(coursesData);
        setCourseStats(statsData);
      })
      .catch((err) => {
        console.error('Error fetching data:', err);
        setError('Failed to load courses');
        setCourseStats([]); // Ensure courseStats is always an array
      })
      .finally(() => setLoading(false));
  }, [modalOpen, confirmDelete]);

  // Open modal for add/edit
  const openModal = (course = null) => {
    setEditId(course?._id || null);
    if (course) {
      reset({
        ...course,
        tags: course.tags ? course.tags.join(', ') : '',
        certificate: {
          enabled: course.certificate?.enabled || false,
          minScore: course.certificate?.minScore || 70,
          templatePath: course.certificate?.templatePath || '',
          driveUrl: course.certificate?.driveUrl || ''
        },
        cubeCost: course.cubeCost || 0
      });
    } else {
      reset(initialForm);
    }
    setModalOpen(true);
    setError('');
    setSuccess('');
  };

  // Add/Edit course
  const onSubmit = async (data) => {
    setError('');
    setSuccess('');
    
    const payload = {
      ...data,
      xp: Number(data.xp),
      tags: data.tags.split(',').map(t => t.trim()).filter(Boolean),
      certificate: {
        enabled: data.certificate.enabled,
        minScore: data.certificate.enabled ? Number(data.certificate.minScore) : 70
      },
      price: Number(data.cubeCost) > 0 ? 'Premium' : 'Free'
    };

    try {
      if (editId) {
        await fetchWithAuth(`/api/admin/update-course/${editId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload)
        });
        await fetchWithAuth(`/api/admin/courses/${editId}/cube-cost`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ cubeCost: data.cubeCost })
        });
        setSuccess('Course updated successfully!');
      } else {
        await fetchWithAuth('/api/admin/create-course', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload)
        });
        setSuccess('Course created successfully!');
      }
      
      setTimeout(() => {
      setModalOpen(false);
        setSuccess('');
      }, 1500);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save course');
    }
  };

  // Delete course
  const handleDelete = async (id) => {
    try {
      await fetchWithAuth(`/api/admin/delete-course/${id}`, {
        method: 'DELETE'
      });
      setConfirmDelete(null);
      setSuccess('Course deleted successfully!');
      setTimeout(() => setSuccess(''), 3000);
    } catch {
      setError('Failed to delete course');
    }
  };

  // Merge courses with stats
  const coursesWithStats = courses.map(course => {
    const stats = Array.isArray(courseStats) ? courseStats.find(stat => stat._id === course._id) : null;
    return {
      ...course,
      totalUsers: stats?.totalEnrollments || 0,
      activeUsers: (stats?.totalEnrollments || 0) - (stats?.completedEnrollments || 0),
      completedUsers: stats?.completedEnrollments || 0,
      avgProgress: stats?.avgScore || 0
    };
  });

  // Filter, search, sort
  let filtered = coursesWithStats.filter(c =>
    (filter === 'All' || c.price === filter) &&
    (c.title.toLowerCase().includes(search.toLowerCase()) || c.instructor.toLowerCase().includes(search.toLowerCase()))
  );
  filtered = filtered.sort((a, b) => {
    if (sort === 'title') return a.title.localeCompare(b.title);
    if (sort === 'xp') return b.xp - a.xp;
    return 0;
  });

  return (
    <div>
      {/* Page Header with Add Button */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-[#39ff14]">Course Management</h2>
        <button 
          onClick={() => openModal()} 
          className="bg-[#39ff14] text-black px-6 py-3 rounded-lg font-mono font-bold shadow-lg hover:bg-[#00ffff] transition-all duration-300 transform hover:scale-105"
        >
          ➕ Add New Course
        </button>
      </div>

      {/* Success Message */}
      {success && (
        <div className="mb-4 p-4 bg-green-900 border border-green-400 rounded-lg text-green-400 font-mono">
          ✅ {success}
        </div>
      )}

      {/* Card Container */}
      <div className="bg-[#232b39] rounded-lg shadow-lg p-6 border border-cyan-400">
        {/* Search and Filter Controls */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6 gap-4">
          <input 
            value={search} 
            onChange={e => setSearch(e.target.value)} 
            className="flex-1 bg-black border border-green-400 rounded px-4 py-2 text-white font-mono focus:outline-none focus:ring-2 focus:ring-[#39ff14]" 
            placeholder="Search courses..." 
          />
          <select 
            value={filter} 
            onChange={e => setFilter(e.target.value)} 
            className="bg-black border border-cyan-400 rounded px-4 py-2 text-cyan-400 font-mono"
          >
            <option value="All">Type: All</option>
            <option value="Free">Free</option>
            <option value="Premium">Premium</option>
          </select>
          <select 
            value={sort} 
            onChange={e => setSort(e.target.value)} 
            className="bg-black border border-cyan-400 rounded px-4 py-2 text-cyan-400 font-mono"
          >
            <option value="title">Sort: Title</option>
            <option value="xp">Sort: XP</option>
          </select>
        </div>

        {/* Table */}
        {loading ? (
          <div className="text-center py-8">
            <div className="text-cyan-400 font-mono text-lg">🔄 Loading courses...</div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full font-mono text-white">
              <thead>
                <tr className="bg-[#181f2a] text-[#39ff14]">
                  <th className="px-4 py-3 text-left">Title</th>
                  <th className="px-4 py-3 text-left">Instructor</th>
                  <th className="px-4 py-3 text-center">XP</th>
                  <th className="px-4 py-3 text-center">Cube Cost</th>
                  <th className="px-4 py-3 text-center">Level</th>
                  <th className="px-4 py-3 text-center">Certificate</th>
                  <th className="px-4 py-3 text-center">Total Users</th>
                  <th className="px-4 py-3 text-center">Active Users</th>
                  <th className="px-4 py-3 text-center">Completed Users</th>
                  <th className="px-4 py-3 text-center">Avg Progress</th>
                  <th className="px-4 py-3 text-center">Analytics</th>
                  <th className="px-4 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(course => (
                  <tr key={course._id} className="hover:bg-[#181f2a] border-b border-gray-700">
                    <td className="px-4 py-3">{course.title}</td>
                    <td className="px-4 py-3">{course.instructor}</td>
                    <td className="px-4 py-3 text-center">{course.xp}</td>
                    <td className="px-4 py-3 text-center">{course.cubeCost}</td>
                    <td className="px-4 py-3 text-center">{course.level}</td>
                    <td className="px-4 py-3 text-center">
                      {course.certificate?.enabled ? (
                        <span className="text-green-400">✓ {course.certificate.minScore}%</span>
                      ) : (
                        <span className="text-gray-400">✗</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">{course.totalUsers}</td>
                    <td className="px-4 py-3 text-center">{course.activeUsers}</td>
                    <td className="px-4 py-3 text-center">{course.completedUsers}</td>
                    <td className="px-4 py-3 text-center">{course.avgProgress}%</td>
                    <td className="px-4 py-3 text-center">
                      <button
                        className="bg-cyan-400 text-black px-3 py-1 rounded font-bold hover:bg-cyan-300 transition"
                        onClick={() => navigate(`/admin/course-analytics/${course._id}`)}
                      >
                        Analytics
                      </button>
                    </td>
                    <td className="px-4 py-3 text-center space-x-2">
                      <button 
                        onClick={() => openModal(course)} 
                        className="text-cyan-400 hover:text-[#39ff14] px-2 py-1 rounded hover:bg-cyan-900 transition"
                      >
                        ✏️ Edit
                      </button>
                      <button 
                        onClick={() => setConfirmDelete(course._id)} 
                        className="text-red-400 hover:text-red-600 px-2 py-1 rounded hover:bg-red-900 transition"
                      >
                        🗑️ Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        
        {error && (
          <div className="mt-4 p-3 bg-red-900 border border-red-400 rounded text-red-400 font-mono">
            ❌ {error}
          </div>
        )}
      </div>
      
      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 p-4">
          <div className="bg-[#232b39] border border-green-400 rounded-lg p-6 w-full max-w-4xl shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold text-[#39ff14]">
                {editId ? '✏️ Edit Course' : '➕ Add New Course'}
              </h3>
              <button 
                onClick={() => setModalOpen(false)}
                className="text-gray-400 hover:text-white text-2xl font-bold"
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              {/* Basic Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-green-400 mb-2 font-semibold">Course Title *</label>
                  <input 
                    {...register('title', { required: 'Title is required' })} 
                    className="w-full px-4 py-2 rounded bg-black border border-green-400 text-white font-mono focus:outline-none focus:ring-2 focus:ring-[#39ff14]" 
                    placeholder="Enter course title"
                  />
                  {errors.title && <div className="text-red-400 text-sm mt-1">{errors.title.message}</div>}
                </div>
                
                <div>
                  <label className="block text-green-400 mb-2 font-semibold">Instructor *</label>
                  <input 
                    {...register('instructor', { required: 'Instructor is required' })} 
                    className="w-full px-4 py-2 rounded bg-black border border-green-400 text-white font-mono focus:outline-none focus:ring-2 focus:ring-[#39ff14]" 
                    placeholder="Enter instructor name"
                  />
                  {errors.instructor && <div className="text-red-400 text-sm mt-1">{errors.instructor.message}</div>}
                </div>
              </div>

              <div>
                <label className="block text-green-400 mb-2 font-semibold">Description *</label>
                <RichTextEditor
                  content={watch('description') || ''}
                  onChange={val => setValue('description', val, { shouldValidate: true })}
                  placeholder="Enter course description..."
                  className="mb-3"
                />
                {errors.description && <div className="text-red-400 text-sm mt-1">{errors.description.message}</div>}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-green-400 mb-2 font-semibold">Duration *</label>
                  <input 
                    {...register('duration', { required: 'Duration is required' })} 
                    className="w-full px-4 py-2 rounded bg-black border border-green-400 text-white font-mono focus:outline-none focus:ring-2 focus:ring-[#39ff14]" 
                    placeholder="e.g., 4 hours"
                  />
                  {errors.duration && <div className="text-red-400 text-sm mt-1">{errors.duration.message}</div>}
                </div>
                
                <div>
                  <label className="block text-green-400 mb-2 font-semibold">XP Points *</label>
                  <input 
                    type="number" 
                    {...register('xp', { required: 'XP is required', min: { value: 0, message: 'XP must be positive' } })} 
                    className="w-full px-4 py-2 rounded bg-black border border-green-400 text-white font-mono focus:outline-none focus:ring-2 focus:ring-[#39ff14]" 
                    placeholder="0"
                  />
                  {errors.xp && <div className="text-red-400 text-sm mt-1">{errors.xp.message}</div>}
                </div>
                
                <div>
                  <label className="block text-green-400 mb-2 font-semibold">Cube Cost (0 = Free)</label>
                  <input
                    type="number"
                    min={0}
                    {...register('cubeCost', { required: 'Cube cost is required', min: { value: 0, message: 'Cube cost must be 0 or more' } })}
                    className="w-full px-4 py-2 rounded bg-black border border-green-400 text-white font-mono focus:outline-none focus:ring-2 focus:ring-[#39ff14]"
                    placeholder="0"
                  />
                  {errors.cubeCost && <div className="text-red-400 text-sm mt-1">{errors.cubeCost.message}</div>}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-green-400 mb-2 font-semibold">Course Type *</label>
                  <select 
                    {...register('type', { required: 'Course type is required' })} 
                    className="w-full px-4 py-2 rounded bg-black border border-green-400 text-white font-mono focus:outline-none focus:ring-2 focus:ring-[#39ff14]"
                  >
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                    <option value="mission-based">Mission-based</option>
                  </select>
                  {errors.type && <div className="text-red-400 text-sm mt-1">{errors.type.message}</div>}
                </div>
                
                <div>
                  <label className="block text-green-400 mb-2 font-semibold">Level *</label>
                  <input 
                    {...register('level', { required: 'Level is required' })} 
                    className="w-full px-4 py-2 rounded bg-black border border-green-400 text-white font-mono focus:outline-none focus:ring-2 focus:ring-[#39ff14]" 
                    placeholder="e.g., Beginner, Advanced"
                  />
                  {errors.level && <div className="text-red-400 text-sm mt-1">{errors.level.message}</div>}
                </div>
              </div>

              <div>
                <label className="block text-green-400 mb-2 font-semibold">Tags</label>
                <input 
                  {...register('tags')} 
                  className="w-full px-4 py-2 rounded bg-black border border-green-400 text-white font-mono focus:outline-none focus:ring-2 focus:ring-[#39ff14]" 
                  placeholder="comma separated tags (e.g., Security, Web, Database)"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-green-400 mb-2 font-semibold">Thumbnail URL</label>
                  <input 
                    {...register('thumbnail')} 
                    className="w-full px-4 py-2 rounded bg-black border border-green-400 text-white font-mono focus:outline-none focus:ring-2 focus:ring-[#39ff14]" 
                    placeholder="https://example.com/thumbnail.jpg"
                  />
                </div>
                
                <div>
                  <label className="block text-green-400 mb-2 font-semibold">Cover Image URL</label>
                  <input 
                    {...register('imageUrl')} 
                    className="w-full px-4 py-2 rounded bg-black border border-green-400 text-white font-mono focus:outline-none focus:ring-2 focus:ring-[#39ff14]" 
                    placeholder="https://example.com/cover.jpg"
                  />
                </div>
              </div>

              {/* Certificate Settings */}
              <div className="border-t border-gray-600 pt-4">
                <h4 className="text-lg font-semibold text-cyan-400 mb-4">🏆 Certificate Settings</h4>
                <div className="flex items-center mb-4">
                  <input 
                    type="checkbox" 
                    {...register('certificate.enabled')} 
                    className="mr-3 w-5 h-5 text-[#39ff14] bg-black border-green-400 rounded focus:ring-[#39ff14]" 
                  />
                  <label className="text-green-400 font-semibold">Enable Certificate for this course</label>
                </div>
                
                {certificateEnabled && (
                  <>
                    <div>
                      <label className="block text-green-400 mb-2 font-semibold">Minimum Score to Pass (%) *</label>
                      <input 
                        type="number" 
                        {...register('certificate.minScore', { 
                          required: certificateEnabled ? 'Minimum score is required when certificate is enabled' : false,
                          min: { value: 0, message: 'Score must be between 0-100' },
                          max: { value: 100, message: 'Score must be between 0-100' }
                        })} 
                        className="w-full md:w-1/3 px-4 py-2 rounded bg-black border border-green-400 text-white font-mono focus:outline-none focus:ring-2 focus:ring-[#39ff14]" 
                        placeholder="70"
                      />
                      {errors.certificate?.minScore && <div className="text-red-400 text-sm mt-1">{errors.certificate.minScore.message}</div>}
                    </div>
                    {/* Certificate Template Upload */}
                    <div className="mt-4">
                      <label className="block text-green-400 mb-2 font-semibold">Certificate Template PDF</label>
                      <input
                        type="file"
                        accept="application/pdf"
                        onChange={async (e) => {
                          if (!e.target.files || !editId) return;
                          const file = e.target.files[0];
                          const formData = new FormData();
                          formData.append('certificate', file);
                          try {
                            const res = await fetch(`/api/admin/courses/${editId}/certificate-template`, {
                              method: 'POST',
                              body: formData,
                              headers: {
                                Authorization: `Bearer ${localStorage.getItem('token')}`
                              }
                            });
                            const data = await res.json();
                            if (res.ok) {
                              setValue('certificate', {
                                ...watch('certificate'),
                                templatePath: data.templatePath
                              });
                              setSuccess('Certificate template uploaded!');
                            } else {
                              setError(data.message || 'Failed to upload template');
                            }
                          } catch (err) {
                            setError('Failed to upload template');
                          }
                        }}
                        className="w-full px-4 py-2 rounded bg-black border border-green-400 text-white font-mono focus:outline-none focus:ring-2 focus:ring-[#39ff14]"
                      />
                      {watch('certificate')?.templatePath && (
                        <div className="mt-2 text-cyan-400 text-sm">Current template: <a href={watch('certificate').templatePath} target="_blank" rel="noopener noreferrer" className="underline">View PDF</a></div>
                      )}
                    </div>
                    {/* Google Drive URL Option */}
                    <div className="mt-4">
                      <label className="block text-green-400 mb-2 font-semibold">Or provide a Google Drive URL</label>
                      <input
                        type="url"
                        placeholder="https://drive.google.com/file/d/.../view"
                        value={watch('certificate')?.driveUrl || ''}
                        onChange={e => setValue('certificate', {
                          ...watch('certificate'),
                          driveUrl: e.target.value
                        })}
                        className="w-full px-4 py-2 rounded bg-black border border-cyan-400 text-white font-mono focus:outline-none focus:ring-2 focus:ring-cyan-400"
                      />
                      {watch('certificate')?.driveUrl && (
                        <div className="mt-2 text-cyan-400 text-sm">Current Drive URL: <a href={watch('certificate').driveUrl} target="_blank" rel="noopener noreferrer" className="underline">{watch('certificate').driveUrl}</a></div>
                      )}
                    </div>
                  </>
                )}
              </div>

              {/* Course Flags */}
              <div className="border-t border-gray-600 pt-4">
                <h4 className="text-lg font-semibold text-cyan-400 mb-4">🚩 Course Flags</h4>
                <div className="flex gap-6">
                  <label className="flex items-center text-green-400">
                    <input 
                      type="checkbox" 
                      {...register('isNew')} 
                      className="mr-2 w-5 h-5 text-[#39ff14] bg-black border-green-400 rounded focus:ring-[#39ff14]" 
                    />
                    Mark as New Course
                  </label>
                  <label className="flex items-center text-green-400">
                    <input 
                      type="checkbox" 
                      {...register('isTrending')} 
                      className="mr-2 w-5 h-5 text-[#39ff14] bg-black border-green-400 rounded focus:ring-[#39ff14]" 
                    />
                    Mark as Trending
                  </label>
                </div>
              </div>

              {/* Form Actions */}
              <div className="flex justify-end gap-4 pt-6 border-t border-gray-600">
                <button 
                  type="button" 
                  onClick={() => setModalOpen(false)} 
                  className="px-6 py-2 rounded bg-gray-700 text-white font-mono hover:bg-gray-800 transition"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-6 py-2 rounded bg-[#39ff14] text-black font-mono font-bold hover:bg-[#00ffff] transition"
                >
                  {editId ? '💾 Update Course' : '➕ Create Course'}
                </button>
            </div>
          </form>
            
            {error && (
              <div className="mt-4 p-3 bg-red-900 border border-red-400 rounded text-red-400 font-mono text-center">
                ❌ {error}
              </div>
            )}
            {success && (
              <div className="mt-4 p-3 bg-green-900 border border-green-400 rounded text-green-400 font-mono text-center">
                ✅ {success}
              </div>
            )}
          </div>
        </div>
      )}
      
      {/* Delete Confirmation */}
      {confirmDelete && (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50">
          <div className="bg-[#232b39] border border-red-400 rounded-lg p-8 w-full max-w-sm shadow-2xl text-center">
            <div className="text-xl text-red-400 font-bold mb-4">Delete this course?</div>
            <div className="mb-6 text-white font-mono">This action cannot be undone.</div>
            <div className="flex justify-center gap-4">
              <button onClick={() => setConfirmDelete(null)} className="px-4 py-2 rounded bg-gray-700 text-white font-mono hover:bg-gray-800">Cancel</button>
              <button onClick={() => handleDelete(confirmDelete)} className="px-4 py-2 rounded bg-red-500 text-white font-mono font-bold hover:bg-red-700">Delete</button>
            </div>
            {error && <div className="text-red-400 mt-2 font-mono">{error}</div>}
          </div>
        </div>
      )}
    </div>
  );
} 