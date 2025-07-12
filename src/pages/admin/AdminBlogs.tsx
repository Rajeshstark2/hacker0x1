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
  const inputClass = "w-full px-4 py-2 rounded bg-black border border-cyan-400 text-white font-mono focus:outline-none focus:ring-2 focus:ring-cyan-400 placeholder-gray-400 transition";

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Admin Blog Management</h1>
        <Button onClick={openAdd}>Add Blog</Button>
      </div>
      {error && <div className="text-red-500 mb-4">{error}</div>}
      {loading ? <div>Loading...</div> : (
        <div className="overflow-x-auto">
          <table className="min-w-full bg-card border">
            <thead>
              <tr>
                <th className="p-2 border">Title</th>
                <th className="p-2 border">Author</th>
                <th className="p-2 border">Category</th>
                <th className="p-2 border">Trending</th>
                <th className="p-2 border">Publish Date</th>
                <th className="p-2 border">Actions</th>
              </tr>
            </thead>
            <tbody>
              {blogs.map(blog => (
                <tr key={blog._id}>
                  <td className="p-2 border">{blog.title}</td>
                  <td className="p-2 border">{blog.author}</td>
                  <td className="p-2 border">{blog.category}</td>
                  <td className="p-2 border">{blog.trending ? 'Yes' : 'No'}</td>
                  <td className="p-2 border">{new Date(blog.publishDate).toLocaleDateString()}</td>
                  <td className="p-2 border space-x-2">
                    <Button size="sm" variant="outline" onClick={() => openEdit(blog)}>Edit</Button>
                    <Button size="sm" variant="destructive" onClick={() => handleDelete(blog._id)}>Delete</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {/* Modal for Add/Edit */}
      {modalOpen && (
        <Dialog open={modalOpen} onOpenChange={closeModal}>
          <div className="fixed inset-0 bg-black/40 z-40 flex items-center justify-center">
            <form onSubmit={handleSubmit} className="bg-card p-8 rounded-lg shadow-lg w-full max-w-lg z-50">
              <h2 className="text-xl font-bold mb-4">{editBlog ? 'Edit Blog' : 'Add Blog'}</h2>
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
                <Button type="button" variant="outline" onClick={closeModal}>Cancel</Button>
                <Button type="submit">{editBlog ? 'Update' : 'Add'}</Button>
              </div>
              {error && <div className="text-red-500 mt-2">{error}</div>}
            </form>
          </div>
        </Dialog>
      )}
    </div>
  );
} 