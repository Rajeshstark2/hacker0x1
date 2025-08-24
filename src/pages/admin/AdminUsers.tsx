import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useForm } from 'react-hook-form';

const initialForm = {
  name: '',
  username: '',
  email: '',
  password: '',
  role: 'student',
  profileImage: '',
};

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [sort, setSort] = useState('name');
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const { register, handleSubmit, reset, formState: { errors } } = useForm({ defaultValues: initialForm });
  const { fetchWithAuth } = useAuth();

  useEffect(() => {
    setLoading(true);
    fetchWithAuth('/api/users')
      .then(res => res.json())
      .then(data => setUsers(data))
      .catch(() => setError('Failed to load users'))
      .finally(() => setLoading(false));
  }, [modalOpen, confirmDelete]);

  const openModal = (user = null) => {
    setEditId(user?._id || null);
    if (user) {
      reset(user);
    } else {
      reset(initialForm);
    }
    setModalOpen(true);
  };

  const onSubmit = async (data) => {
    setError('');
    setSuccess('');
    setNewUserPassword('');
    
    try {
      if (editId) {
        const response = await fetchWithAuth(`/api/users/${editId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data),
        });
        const result = await response.json();
        if (response.ok) {
          setSuccess('User updated successfully');
          setTimeout(() => setModalOpen(false), 1500);
        } else {
          setError(result.message || 'Failed to update user');
        }
      } else {
        const response = await fetchWithAuth('/api/users', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data),
        });
        const result = await response.json();
        if (response.ok) {
          setSuccess('User created successfully');
          setNewUserPassword(result.defaultPassword);
          setTimeout(() => {
            setModalOpen(false);
            setNewUserPassword('');
          }, 3000);
        } else {
          setError(result.message || 'Failed to create user');
        }
      }
    } catch (err) {
      setError('Failed to save user');
    }
  };

  const handleDelete = async (id) => {
    try {
      await fetchWithAuth(`/api/users/${id}`, {
        method: 'DELETE',
      });
      setConfirmDelete(null);
    } catch {
      setError('Failed to delete user');
    }
  };

  let filtered = users.filter(u =>
    (filter === 'All' || u.role === filter) &&
    (u.name?.toLowerCase().includes(search.toLowerCase()) || u.username?.toLowerCase().includes(search.toLowerCase()) || u.email?.toLowerCase().includes(search.toLowerCase()))
  );
  filtered = filtered.sort((a, b) => {
    if (sort === 'name') return a.name.localeCompare(b.name);
    if (sort === 'role') return a.role.localeCompare(b.role);
    return 0;
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold section-header">Users</h2>
        <button onClick={() => openModal()} className="bg-cyber-green text-black px-4 py-2 rounded-lg font-mono font-bold shadow hover:bg-cyber-green/80 transition">Add New User</button>
      </div>
      <div className="bg-[#2C2C2C] rounded-xl shadow-lg p-4 border border-cyber-green/30">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4 gap-2">
          <input value={search} onChange={e => setSearch(e.target.value)} className="bg-[#1A1A1A] border border-cyber-green/50 rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:ring-2 focus:ring-cyber-green" placeholder="Search users..." />
          <select value={filter} onChange={e => setFilter(e.target.value)} className="bg-[#1A1A1A] border border-cyber-green/50 rounded-lg px-3 py-2 text-cyber-green font-mono">
            <option value="All">Role: All</option>
            <option value="student">Student</option>
            <option value="admin">Admin</option>
          </select>
          <select value={sort} onChange={e => setSort(e.target.value)} className="bg-[#1A1A1A] border border-cyber-green/50 rounded-lg px-3 py-2 text-cyber-green font-mono">
            <option value="name">Sort: Name</option>
            <option value="role">Sort: Role</option>
          </select>
        </div>
        {loading ? (
          <div className="text-cyber-green font-mono py-8 text-center">Loading users...</div>
        ) : (
          <div className="overflow-x-auto rounded-lg">
            <div className="min-w-[700px]">
              <table className="w-full font-mono text-white">
              <thead>
                <tr className="bg-[#181f2a] text-cyber-green">
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-left">Username</th>
                  <th className="px-4 py-3 text-left">Email</th>
                  <th className="px-4 py-3 text-center">Role</th>
                  <th className="px-4 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(user => (
                  <tr key={user._id} className="border-b border-[#2a3441] hover:bg-[#2a3441] transition-colors">
                    <td className="px-4 py-3 flex items-center gap-2">
                      {user.profileImage && /[\u{1F300}-\u{1FAFF}]/u.test(user.profileImage) ? (
                        <span className="text-xl">{user.profileImage}</span>
                      ) : user.profileImage ? (
                        <img src={user.profileImage} alt="profile" className="w-6 h-6 rounded-full border border-cyber-green" />
                      ) : null}
                      <span className="font-medium text-cyber-green">{user.name}</span>
                    </td>
                    <td className="px-4 py-3">{user.username}</td>
                    <td className="px-4 py-3">{user.email}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2 py-1 rounded-lg font-mono text-xs ${
                        user.role === 'admin'
                          ? 'bg-purple-500/20 text-purple-400'
                          : 'bg-blue-500/20 text-blue-400'
                      }`}>
                        {user.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center space-x-2">
                      <button onClick={() => openModal(user)} className="text-cyber-green hover:text-cyber-green/80 font-mono">Edit</button>
                      <button onClick={() => setConfirmDelete(user._id)} className="text-red-400 hover:text-red-300 font-mono">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        )}
        {error && <div className="text-red-400 mt-2 font-mono">{error}</div>}
        {success && <div className="text-green-400 mt-2 font-mono">{success}</div>}
        {newUserPassword && (
          <div className="bg-yellow-900 border border-yellow-400 rounded p-3 mt-2">
            <div className="text-yellow-400 font-bold mb-1">Default Password Generated:</div>
            <div className="text-white font-mono bg-black p-2 rounded">{newUserPassword}</div>
            <div className="text-yellow-300 text-sm mt-1">Share this password with the user. They should change it on first login.</div>
          </div>
        )}
      </div>
      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSubmit(onSubmit)} className="bg-[#232b39] border border-green-400 rounded-lg p-8 w-full max-w-lg shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold section-header mb-4">{editId ? 'Edit User' : 'Add New User'}</h3>
            <label className="block text-green-400 mb-1">Name</label>
            <input {...register('name', { required: true })} className="w-full mb-3 px-3 py-2 rounded bg-black border border-green-400 text-white font-mono" />
            {errors.name && <div className="text-red-400 mb-2">Name is required</div>}
            <label className="block text-green-400 mb-1">Username</label>
            <input {...register('username', { required: true })} className="w-full mb-3 px-3 py-2 rounded bg-black border border-green-400 text-white font-mono" />
            {errors.username && <div className="text-red-400 mb-2">Username is required</div>}
            <label className="block text-green-400 mb-1">Email</label>
            <input type="email" {...register('email', { required: true })} className="w-full mb-3 px-3 py-2 rounded bg-black border border-green-400 text-white font-mono" />
            {errors.email && <div className="text-red-400 mb-2">Email is required</div>}
            {!editId && (
              <>
                <label className="block text-green-400 mb-1">Password (leave empty for auto-generated)</label>
                <input type="password" {...register('password')} className="w-full mb-3 px-3 py-2 rounded bg-black border border-green-400 text-white font-mono" />
              </>
            )}
            <label className="block text-green-400 mb-1">Role</label>
            <select {...register('role', { required: true })} className="w-full mb-3 px-3 py-2 rounded bg-black border border-green-400 text-white font-mono">
              <option value="admin">Admin</option>
              <option value="student">Student</option>
            </select>
            <label className="block text-green-400 mb-1">Profile Image URL</label>
            <input {...register('profileImage')} className="w-full mb-3 px-3 py-2 rounded bg-black border border-green-400 text-white font-mono" />
            
            <div className="flex gap-2 mt-6">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded bg-gray-700 text-white font-mono hover:bg-gray-800">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded bg-[#39ff14] text-black font-mono font-bold hover:bg-[#00ffff]">{editId ? 'Save' : 'Add'}</button>
            </div>
            {error && <div className="text-red-400 mt-2 font-mono">{error}</div>}
          </form>
        </div>
      )}
      {/* Delete Confirmation */}
      {confirmDelete && (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50">
          <div className="bg-[#232b39] border border-red-400 rounded-lg p-8 w-full max-w-sm shadow-2xl text-center">
            <div className="text-xl text-red-400 font-bold mb-4">Delete this user?</div>
            <div className="mb-6 text-white font-mono">This action cannot be undone.</div>
            <div className="flex justify-center gap-4">
              <button onClick={() => setConfirmDelete(null)} className="px-4 py-2 rounded bg-gray-700 text-white font-mono hover:bg-gray-800">Cancel</button>
              <button onClick={() => handleDelete(confirmDelete)} className="px-4 py-2 rounded bg-red-500 text-white font-mono font-bold hover:bg-red-700">Delete</button>
            </div>
                    {error && <div className="text-red-400 mt-2 font-mono">{error}</div>}
        {success && <div className="text-green-400 mt-2 font-mono">{success}</div>}
      </div>
        </div>
      )}
    </div>
  );
} 