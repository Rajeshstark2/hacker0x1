import React, { useEffect, useState, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useForm } from 'react-hook-form';
import { TrendingUp, TrendingDown, User, Edit2, Search, Trophy, SortAsc, SortDesc } from 'lucide-react';

export default function AdminCubes() {
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editUser, setEditUser] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const { register, handleSubmit, reset } = useForm();
  const [defaultCubes, setDefaultCubes] = useState(10);
  const [savingDefault, setSavingDefault] = useState(false);
  const [defaultMsg, setDefaultMsg] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('cubes');
  const [sortOrder, setSortOrder] = useState('desc');
  const defaultInputRef = useRef();
  const { fetchWithAuth } = useAuth();

  const fetchUsers = () => {
    setLoading(true);
    fetchWithAuth('/api/users?ts=' + Date.now())
      .then(res => res.json())
      .then(data => {
        setUsers(data);
        setFilteredUsers(data);
      })
      .catch(() => setError('Failed to load users'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchUsers();
    fetchWithAuth('/api/admin/default-cubes')
      .then(res => res.json())
      .then(data => setDefaultCubes(data.cubesForNewUser))
      .catch(() => {});
  }, []);

  // Filter and sort users
  useEffect(() => {
    let filtered = users.filter(user => {
      const searchLower = searchTerm.toLowerCase();
      return (
        user.name?.toLowerCase().includes(searchLower) ||
        user.username?.toLowerCase().includes(searchLower) ||
        user.email?.toLowerCase().includes(searchLower)
      );
    });

    // Sort users
    filtered.sort((a, b) => {
      let aValue: any, bValue: any;
      
      switch (sortBy) {
        case 'cubes':
          aValue = a.cubes || 0;
          bValue = b.cubes || 0;
          break;
        case 'name':
          aValue = a.name || a.username || '';
          bValue = b.name || b.username || '';
          break;
        case 'username':
          aValue = a.username || '';
          bValue = b.username || '';
          break;
        case 'email':
          aValue = a.email || '';
          bValue = b.email || '';
          break;
        default:
          aValue = a.cubes || 0;
          bValue = b.cubes || 0;
      }

      if (sortOrder === 'asc') {
        if (typeof aValue === 'string' && typeof bValue === 'string') {
          return aValue.localeCompare(bValue);
        }
        return aValue > bValue ? 1 : -1;
      } else {
        if (typeof aValue === 'string' && typeof bValue === 'string') {
          return bValue.localeCompare(aValue);
        }
        return aValue < bValue ? 1 : -1;
      }
    });

    setFilteredUsers(filtered);
  }, [users, searchTerm, sortBy, sortOrder]);

  // Calculate rank for each user
  const getRank = (user) => {
    const sortedByCubes = [...users].sort((a, b) => (b.cubes || 0) - (a.cubes || 0));
    const index = sortedByCubes.findIndex(u => u._id === user._id);
    return index + 1;
  };

  const handleSort = (column) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('desc');
    }
  };

  // Analytics
  const totalCubes = users.reduce((sum, u) => sum + (u.cubes || 0), 0);
  const avgCubes = users.length ? (totalCubes / users.length).toFixed(2) : 0;
  const topUsers = [...users].sort((a, b) => (b.cubes || 0) - (a.cubes || 0)).slice(0, 5);

  const openModal = (user) => {
    setEditUser(user);
    reset({ cubes: user.cubes });
    setModalOpen(true);
  };

  const onSubmit = async (data) => {
    try {
      await fetchWithAuth('/api/users/' + editUser._id, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: editUser.name,
          username: editUser.username,
          email: editUser.email,
          role: editUser.role,
          profileImage: editUser.profileImage,
          cubes: Number(data.cubes)
        })
      });
      setModalOpen(false);
      fetchUsers();
    } catch {
      setError('Failed to update cubes');
    }
  };

  return (
    <div className="min-h-screen p-6">
      <h2 className="text-3xl font-bold section-header mb-6 text-center">🎲 Cube Control & Analytics</h2>

      {/* Default Cubes Section */}
      <div className="bg-[#2C2C2C] border border-cyber-green/30 rounded-xl p-6 flex flex-col md:flex-row items-center justify-between gap-4 mb-8 shadow">
        <div>
          <div className="text-cyber-green font-mono font-bold text-lg mb-1">Default Cubes for New Users</div>
          <div className="text-xs text-gray-400 mb-2">This value is given to every new user on registration.</div>
        </div>
        <form
          className="flex items-center gap-2"
          onSubmit={async e => {
            e.preventDefault();
            setSavingDefault(true);
            setDefaultMsg('');
            try {
              await fetchWithAuth('/api/admin/default-cubes', {
                method: 'PUT',
                headers: {
                  'Content-Type': 'application/json'
                },
                body: JSON.stringify({ cubesForNewUser: defaultCubes })
              });
              const res = await fetchWithAuth('/api/admin/default-cubes');
              const data = await res.json();
              setDefaultCubes(data.cubesForNewUser);
              setDefaultMsg('Saved!');
            } catch {
              setDefaultMsg('Failed to save');
            } finally {
              setSavingDefault(false);
            }
          }}
        >
          <input
            type="number"
            min="0"
            value={defaultCubes}
            onChange={e => setDefaultCubes(Number(e.target.value))}
            ref={defaultInputRef}
            className="w-24 px-3 py-2 rounded-lg bg-[#1A1A1A] border border-cyber-green/50 text-cyber-green font-mono text-lg text-center mr-2 focus:outline-none focus:ring-2 focus:ring-cyber-green"
          />
          <button type="submit" className="px-4 py-2 rounded-lg bg-cyber-green text-black font-mono font-bold hover:bg-cyber-green/80 transition" disabled={savingDefault}>
            {savingDefault ? 'Saving...' : 'Save'}
          </button>
          {defaultMsg && <span className="ml-2 text-cyber-green font-mono">{defaultMsg}</span>}
        </form>
      </div>

      {/* Analytics Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-[#2C2C2C] border border-cyber-green/30 rounded-xl p-6 flex flex-col items-center shadow">
          <TrendingUp className="w-8 h-8 text-cyber-green mb-2" />
          <div className="text-2xl font-bold text-cyber-green">{totalCubes}</div>
          <div className="text-xs text-gray-400">Total Cubes</div>
        </div>
        <div className="bg-[#2C2C2C] border border-cyber-green/30 rounded-xl p-6 flex flex-col items-center shadow">
          <User className="w-8 h-8 text-cyan-400 mb-2" />
          <div className="text-2xl font-bold text-cyan-400">{avgCubes}</div>
          <div className="text-xs text-gray-400">Average Cubes per User</div>
        </div>
        <div className="bg-[#2C2C2C] border border-cyber-green/30 rounded-xl p-6 flex flex-col items-center shadow">
          <TrendingDown className="w-8 h-8 text-yellow-400 mb-2" />
          <div className="text-xs text-gray-400 mb-1">Top 5 Users</div>
          <ul className="text-yellow-300 text-sm font-mono">
            {topUsers.map(u => (
              <li key={u._id}>{u.name || u.username}: <span className="font-bold">{u.cubes}</span></li>
            ))}
          </ul>
        </div>
      </div>

      {/* Search and Filter Section */}
      <div className="bg-[#2C2C2C] border border-cyber-green/30 rounded-xl shadow-lg p-4 mb-6">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search users by name, username, or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-[#1A1A1A] border border-cyber-green/50 rounded-lg text-white font-mono focus:outline-none focus:ring-2 focus:ring-cyber-green"
            />
          </div>
          <div className="text-sm text-gray-400 font-mono">
            Showing {filteredUsers.length} of {users.length} users
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-[#2C2C2C] border border-cyber-green/30 rounded-xl shadow-lg p-4">
        <div className="overflow-x-auto">
          <div className="min-w-[800px]">
            <table className="w-full font-mono text-white">
            <thead>
              <tr className="bg-[#181f2a] text-cyber-green">
                <th className="px-4 py-2 cursor-pointer hover:bg-[#2a3441] transition-colors" onClick={() => handleSort('rank')}>
                  <div className="flex items-center gap-1">
                    <Trophy className="w-4 h-4" />
                    Rank
                    {sortBy === 'rank' && (
                      sortOrder === 'asc' ? <SortAsc className="w-3 h-3" /> : <SortDesc className="w-3 h-3" />
                    )}
                  </div>
                </th>
                <th className="px-4 py-2 cursor-pointer hover:bg-[#2a3441] transition-colors" onClick={() => handleSort('name')}>
                  <div className="flex items-center gap-1">
                    User
                    {sortBy === 'name' && (
                      sortOrder === 'asc' ? <SortAsc className="w-3 h-3" /> : <SortDesc className="w-3 h-3" />
                    )}
                  </div>
                </th>
                <th className="px-4 py-2 cursor-pointer hover:bg-[#2a3441] transition-colors" onClick={() => handleSort('username')}>
                  <div className="flex items-center gap-1">
                    Username
                    {sortBy === 'username' && (
                      sortOrder === 'asc' ? <SortAsc className="w-3 h-3" /> : <SortDesc className="w-3 h-3" />
                    )}
                  </div>
                </th>
                <th className="px-4 py-2 cursor-pointer hover:bg-[#2a3441] transition-colors" onClick={() => handleSort('email')}>
                  <div className="flex items-center gap-1">
                    Email
                    {sortBy === 'email' && (
                      sortOrder === 'asc' ? <SortAsc className="w-3 h-3" /> : <SortDesc className="w-3 h-3" />
                    )}
                  </div>
                </th>
                <th className="px-4 py-2 cursor-pointer hover:bg-[#2a3441] transition-colors" onClick={() => handleSort('cubes')}>
                  <div className="flex items-center gap-1">
                    Cubes
                    {sortBy === 'cubes' && (
                      sortOrder === 'asc' ? <SortAsc className="w-3 h-3" /> : <SortDesc className="w-3 h-3" />
                    )}
                  </div>
                </th>
                <th className="px-4 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-gray-400">
                    Loading users...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-gray-400">
                    {searchTerm ? 'No users found matching your search.' : 'No users found.'}
                  </td>
                </tr>
              ) : (
                filteredUsers.map(user => (
                  <tr key={user._id} className="hover:bg-[#181f2a] transition-colors">
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-2">
                        {getRank(user) <= 3 ? (
                          <Trophy className={`w-4 h-4 ${getRank(user) === 1 ? 'text-yellow-400' : getRank(user) === 2 ? 'text-gray-400' : 'text-orange-600'}`} />
                        ) : (
                          <span className="w-4 h-4"></span>
                        )}
                        <span className={`font-bold ${getRank(user) <= 3 ? 'text-yellow-400' : 'text-gray-300'}`}>
                          #{getRank(user)}
                        </span>
                      </div>
                    </td>
                  <td className="px-4 py-2 flex items-center gap-2">
                    {user.profileImage && /[\u{1F300}-\u{1FAFF}]/u.test(user.profileImage) ? (
                      <span className="text-xl">{user.profileImage}</span>
                    ) : user.profileImage ? (
                      <img src={user.profileImage} alt="profile" className="w-6 h-6 rounded-full border border-cyan-400" />
                    ) : null}
                    {user.name}
                  </td>
                    <td className="px-4 py-2 text-gray-300">@{user.username}</td>
                    <td className="px-4 py-2 text-gray-400">{user.email}</td>
                  <td className="px-4 py-2 text-green-400 font-bold">{user.cubes}</td>
                  <td className="px-4 py-2">
                      <button 
                        onClick={() => openModal(user)} 
                        className="text-cyan-400 hover:text-green-400 flex items-center gap-1 transition-colors"
                      >
                        <Edit2 className="w-4 h-4" />Edit
                      </button>
                  </td>
                </tr>
                ))
              )}
            </tbody>
          </table>
          </div>
        </div>
        {error && <div className="text-red-400 mt-2 font-mono">{error}</div>}
      </div>

      {/* Edit Cubes Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 p-4">
          <form onSubmit={handleSubmit(onSubmit)} className="bg-[#2C2C2C] border border-cyber-green/50 rounded-xl p-8 w-full max-w-sm shadow-2xl relative">
            <h3 className="text-xl font-bold text-cyber-green mb-4 font-mono">Edit Cubes for {editUser.name || editUser.username}</h3>
            <div className="mb-4">
              <div className="text-sm text-gray-400 mb-1">Current Rank: #{getRank(editUser)}</div>
              <div className="text-sm text-gray-400">Current Cubes: {editUser.cubes}</div>
            </div>
            <label className="block text-green-400 mb-1">New Cubes Amount</label>
            <input 
              type="number" 
              min="0" 
              {...register('cubes', { required: true })} 
              className="w-full mb-4 px-3 py-2 rounded bg-black border border-green-400 text-white font-mono" 
            />
            <div className="flex gap-2 mt-6">
              <button 
                type="button" 
                onClick={() => setModalOpen(false)} 
                className="px-4 py-2 rounded bg-gray-700 text-white font-mono hover:bg-gray-800 transition-colors"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="px-4 py-2 rounded bg-green-500 text-black font-mono font-bold hover:bg-green-600 transition-colors"
              >
                Save
              </button>
            </div>
            {error && <div className="text-red-400 mt-2 font-mono">{error}</div>}
          </form>
        </div>
      )}
    </div>
  );
} 