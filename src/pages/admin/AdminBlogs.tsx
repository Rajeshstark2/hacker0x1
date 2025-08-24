import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';

const API_URL = '/api/admin/blogs';

const emptyBlog = {
  title: '',
  summary: '',
  content: '',
  author: '',
  publishDate: '',
  readTime: '',
  category: '',
  image: '',
  trending: false,
  tags: '', // comma separated for input
};

const categories = ['Web Security', 'Malware Analysis', 'Network Security', 'Cryptography', 'News'];

export default function AdminBlogs() {
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editBlog, setEditBlog] = useState(null);
  const [form, setForm] = useState(emptyBlog);
  const [error, setError] = useState('');

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  const fetchBlogs = async () => {
    setLoading(true);
    try {
      const res = await axios.get(API_URL, { headers: getAuthHeaders() });
      setBlogs(res.data);
    } catch (err) {
      setError('Failed to fetch blogs');
    }
    setLoading(false);
  };

  useEffect(() => { fetchBlogs(); }, []);

  const openAdd = () => {
    setEditBlog(null);
    setForm(emptyBlog);
    setModalOpen(true);
  };

  const openEdit = (blog) => {
    setEditBlog(blog);
    setForm({ ...blog, tags: blog.tags.join(', ') });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setError('');
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm(f => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const payload = { ...form, tags: form.tags.split(',').map(t => t.trim()), publishDate: form.publishDate || new Date() };
    try {
      if (editBlog) {
        await axios.put(`${API_URL}/${editBlog._id}`, payload, { headers: getAuthHeaders() });
      } else {
        await axios.post(API_URL, payload, { headers: getAuthHeaders() });
      }
      fetchBlogs();
      closeModal();
    } catch (err) {
      setError(err.response?.data?.error || 'Error saving blog');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this blog?')) return;
    try {
      await axios.delete(`${API_URL}/${id}`, { headers: getAuthHeaders() });
      fetchBlogs();
    } catch (err) {
      setError('Error deleting blog');
    }
  };

  // Add a reusable input class for better visibility
  const inputClass = "w-full px-4 py-2 rounded-lg bg-[#1A1A1A] border border-cyber-green/50 text-white font-mono focus:outline-none focus:ring-2 focus:ring-cyber-green placeholder-gray-400 transition";

  return (
    <div className="min-h-screen pt-20 px-4 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-cyber-green font-mono">📝 Blog Management</h1>
          <Button onClick={openAdd} className="bg-cyber-green text-black hover:bg-cyber-green/80 font-mono">Add Blog</Button>
        </div>
        {error && <div className="text-red-400 mb-4 font-mono bg-red-500/10 border border-red-500/30 rounded-lg p-3">{error}</div>}
        {loading ? (
          <div className="text-cyber-green font-mono py-8 text-center">Loading blogs...</div>
        ) : (
          <div className="bg-[#2C2C2C] rounded-xl shadow-lg p-4 border border-cyber-green/30">
            <div className="overflow-x-auto rounded-lg">
              <div className="min-w-[700px]">
                <table className="w-full font-mono text-white">
                <thead>
                  <tr className="bg-[#181f2a] text-cyber-green">
                    <th className="px-4 py-3 text-left">Title</th>
                    <th className="px-4 py-3 text-left">Author</th>
                    <th className="px-4 py-3 text-center">Category</th>
                    <th className="px-4 py-3 text-center">Trending</th>
                    <th className="px-4 py-3 text-center">Publish Date</th>
                    <th className="px-4 py-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {blogs.map(blog => (
                    <tr key={blog._id} className="border-b border-[#2a3441] hover:bg-[#2a3441] transition-colors">
                      <td className="px-4 py-3 font-medium text-cyber-green">{blog.title}</td>
                      <td className="px-4 py-3">{blog.author}</td>
                      <td className="px-4 py-3 text-center">
                        <span className="px-2 py-1 rounded-lg font-mono text-xs bg-blue-500/20 text-blue-400">
                          {blog.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`px-2 py-1 rounded-lg font-mono text-xs ${
                          blog.trending
                            ? 'bg-yellow-500/20 text-yellow-400'
                            : 'bg-gray-500/20 text-gray-400'
                        }`}>
                          {blog.trending ? 'Yes' : 'No'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">{new Date(blog.publishDate).toLocaleDateString()}</td>
                      <td className="px-4 py-3 text-center space-x-2">
                        <Button size="sm" variant="outline" onClick={() => openEdit(blog)} className="border-cyber-green text-cyber-green hover:bg-cyber-green/10 font-mono">Edit</Button>
                        <Button size="sm" variant="destructive" onClick={() => handleDelete(blog._id)} className="bg-red-500/20 text-red-400 border-red-400 hover:bg-red-500/30 font-mono">Delete</Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>
          </div>
        )}
        {/* Modal for Add/Edit */}
        {modalOpen && (
          <Dialog open={modalOpen} onOpenChange={closeModal}>
            <div className="fixed inset-0 bg-black/80 z-40 flex items-center justify-center p-4">
              <form onSubmit={handleSubmit} className="bg-[#2C2C2C] border border-cyber-green/50 rounded-xl p-8 shadow-lg w-full max-w-lg z-50 max-h-[90vh] overflow-y-auto">
                <h2 className="text-xl font-bold mb-4 text-cyber-green font-mono">{editBlog ? 'Edit Blog' : 'Add Blog'}</h2>
              <div className="grid gap-3">
                <input name="title" value={form.title} onChange={handleChange} placeholder="Title" className={inputClass} required />
                <input name="summary" value={form.summary} onChange={handleChange} placeholder="Summary" className={inputClass} required />
                <textarea name="content" value={form.content} onChange={handleChange} placeholder="Content" className={inputClass} rows={4} required />
                <input name="author" value={form.author} onChange={handleChange} placeholder="Author" className={inputClass} required />
                <input name="publishDate" value={form.publishDate} onChange={handleChange} type="date" className={inputClass} />
                <input name="readTime" value={form.readTime} onChange={handleChange} placeholder="Read Time (e.g. 8 min)" className={inputClass} required />
                <select name="category" value={form.category} onChange={handleChange} className={inputClass} required>
                  <option value="">Select Category</option>
                  {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                </select>
                <input name="image" value={form.image} onChange={handleChange} placeholder="Image URL" className={inputClass} />
                <input name="tags" value={form.tags} onChange={handleChange} placeholder="Tags (comma separated)" className={inputClass} />
                <label className="flex items-center gap-2 text-white">
                  <input type="checkbox" name="trending" checked={form.trending} onChange={handleChange} /> Trending
                </label>
              </div>
                <div className="flex justify-end gap-2 mt-4">
                  <Button type="button" variant="outline" onClick={closeModal} className="border-gray-500 text-gray-400 hover:bg-gray-500/20 font-mono">Cancel</Button>
                  <Button type="submit" className="bg-cyber-green text-black hover:bg-cyber-green/80 font-mono">{editBlog ? 'Update' : 'Add'}</Button>
                </div>
                {error && <div className="text-red-400 mt-2 font-mono bg-red-500/10 border border-red-500/30 rounded-lg p-3">{error}</div>}
              </form>
            </div>
          </Dialog>
        )}
      </div>
    </div>
  );
} 