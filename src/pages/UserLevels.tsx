import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  TrophyIcon as Trophy,
  BoltIcon as Zap,
  UserIcon as User,
  MagnifyingGlassIcon as Search,
  StarIcon as Crown,
  ArrowsPointingOutIcon as Target,
  ChartBarIcon as BarChart3,
  StarIcon as Star,
  ArrowTrendingUpIcon as TrendingUp,
  TrophyIcon as Award,
  UsersIcon as Users
} from '@heroicons/react/24/outline';
import { useAuth } from '../context/AuthContext';

const UserLevels = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('level');
  const [sortOrder, setSortOrder] = useState('desc');
  const [selectedUser, setSelectedUser] = useState(null);
  const [showUserDetails, setShowUserDetails] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/xp-leaderboard', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (!res.ok) throw new Error('Failed to fetch users');
      const data = await res.json();
      setUsers(data);
    } catch (err) {
      setError('Could not load user levels.');
    } finally {
      setLoading(false);
    }
  };

  // Filter and sort users
  const filteredUsers = users
    .filter(user => {
      const searchLower = searchTerm.toLowerCase();
      return (
        user.name?.toLowerCase().includes(searchLower) ||
        user.username?.toLowerCase().includes(searchLower) ||
        user.email?.toLowerCase().includes(searchLower)
      );
    })
    .sort((a, b) => {
      let aValue, bValue;
      
      switch (sortBy) {
        case 'level':
          aValue = a.level || 1;
          bValue = b.level || 1;
          break;
        case 'xp':
          aValue = a.xp || 0;
          bValue = b.xp || 0;
          break;
        case 'name':
          aValue = a.name || a.username || '';
          bValue = b.name || b.username || '';
          break;
        case 'rank':
          const sortedByLevel = [...users].sort((a, b) => (b.level || 1) - (a.level || 1));
          aValue = sortedByLevel.findIndex(u => u._id === a._id) + 1;
          bValue = sortedByLevel.findIndex(u => u._id === b._id) + 1;
          break;
        default:
          aValue = a.level || 1;
          bValue = b.level || 1;
      }

      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

  // Calculate rank for each user
  const getRank = (user) => {
    const sortedByLevel = [...users].sort((a, b) => (b.level || 1) - (a.level || 1));
    const index = sortedByLevel.findIndex(u => u._id === user._id);
    return index + 1;
  };

  // Level progression calculation
  const calculateLevelProgress = (user) => {
    const currentLevel = user.level || 1;
    const currentXP = user.xp || 0;
    
    // Simple progression: each level requires 1000 XP more than the previous
    const xpForCurrentLevel = (currentLevel - 1) * 1000;
    const xpForNextLevel = currentLevel * 1000;
    const progress = ((currentXP - xpForCurrentLevel) / (xpForNextLevel - xpForCurrentLevel)) * 100;
    
    return Math.min(100, Math.max(0, progress));
  };

  // Analytics
  const levelDistribution = users.reduce((acc, user) => {
    const level = user.level || 1;
    acc[level] = (acc[level] || 0) + 1;
    return acc;
  }, {});

  const averageLevel = users.length > 0 
    ? (users.reduce((sum, user) => sum + (user.level || 1), 0) / users.length).toFixed(1)
    : 0;

  const maxLevel = Math.max(...users.map(u => u.level || 1));
  const minLevel = Math.min(...users.map(u => u.level || 1));

  const topUsers = [...users].sort((a, b) => (b.level || 1) - (a.level || 1)).slice(0, 10);

  const handleSort = (column) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('desc');
    }
  };

  const handleUserClick = (user) => {
    setSelectedUser(user);
    setShowUserDetails(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#181f2a] pt-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-green-400 font-mono py-8 text-center">Loading user levels...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#181f2a] pt-20 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <Card className="mb-8 border-green-400/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-green-400">
              <Trophy className="w-6 h-6" /> User Levels & Rankings
            </CardTitle>
          </CardHeader>
        </Card>

        {/* Analytics Section */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card className="border-green-400/30">
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 mb-2">
                <Trophy className="w-6 h-6 text-green-400" />
                <span className="text-sm text-gray-400">Average Level</span>
              </div>
              <div className="text-2xl font-bold text-green-400">{averageLevel}</div>
            </CardContent>
          </Card>

          <Card className="border-blue-400/30">
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 mb-2">
                <Crown className="w-6 h-6 text-blue-400" />
                <span className="text-sm text-gray-400">Highest Level</span>
              </div>
              <div className="text-2xl font-bold text-blue-400">{maxLevel}</div>
            </CardContent>
          </Card>

          <Card className="border-yellow-400/30">
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 mb-2">
                <Target className="w-6 h-6 text-yellow-400" />
                <span className="text-sm text-gray-400">Lowest Level</span>
              </div>
              <div className="text-2xl font-bold text-yellow-400">{minLevel}</div>
            </CardContent>
          </Card>

          <Card className="border-purple-400/30">
            <CardContent className="pt-6">
              <div className="flex items-center gap-2 mb-2">
                <Users className="w-6 h-6 text-purple-400" />
                <span className="text-sm text-gray-400">Total Users</span>
              </div>
              <div className="text-2xl font-bold text-purple-400">{users.length}</div>
            </CardContent>
          </Card>
        </div>

        {/* Top 10 Users */}
        <Card className="mb-8 border-yellow-400/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-yellow-400">
              <Crown className="w-5 h-5" /> Top 10 Users by Level
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              {topUsers.map((user, index) => (
                <div 
                  key={user._id}
                  onClick={() => handleUserClick(user)}
                  className="bg-[#232b39] border border-yellow-500/30 rounded-lg p-4 cursor-pointer hover:bg-[#2a3441] transition-colors"
                >
                  <div className="flex items-center gap-3 mb-2">
                    {index < 3 ? (
                      <Trophy className={`w-5 h-5 ${index === 0 ? 'text-yellow-400' : index === 1 ? 'text-gray-400' : 'text-orange-600'}`} />
                    ) : (
                      <span className="w-5 h-5"></span>
                    )}
                    <span className="font-bold text-yellow-400">#{index + 1}</span>
                  </div>
                  <div className="text-sm font-bold text-white mb-1">{user.name || user.username}</div>
                  <div className="text-xs text-gray-400 mb-2">@{user.username}</div>
                  <div className="flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-green-400" />
                    <span className="text-green-400 font-bold">Level {user.level}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <Zap className="w-4 h-4 text-yellow-400" />
                    <span className="text-yellow-400 text-sm">{user.xp} XP</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Search and Filter */}
        <Card className="mb-8 border-green-400/30">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Search users by name, username, or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="text-sm text-gray-400 font-mono">
                Showing {filteredUsers.length} of {users.length} users
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Users Table */}
        <Card className="border-green-400/30">
          <CardHeader>
            <CardTitle className="text-green-400">All Users by Level</CardTitle>
          </CardHeader>
          <CardContent>
            {error ? (
              <div className="text-red-400 font-mono py-8 text-center">{error}</div>
            ) : (
              <div className="overflow-x-auto rounded-lg shadow">
                <table className="min-w-full bg-[#232b39] text-left rounded-lg">
                  <thead>
                    <tr className="text-green-400 text-xs uppercase">
                      <th className="py-3 px-4 cursor-pointer hover:bg-[#2a3441] transition-colors" onClick={() => handleSort('rank')}>
                        <div className="flex items-center gap-1">
                          <Trophy className="w-4 h-4" />
                          Rank
                          {sortBy === 'rank' && (
                            sortOrder === 'asc' ? <TrendingUp className="w-3 h-3" /> : <TrendingUp className="w-3 h-3 rotate-180" />
                          )}
                        </div>
                      </th>
                      <th className="py-3 px-4 cursor-pointer hover:bg-[#2a3441] transition-colors" onClick={() => handleSort('name')}>
                        <div className="flex items-center gap-1">
                          <User className="w-4 h-4" />
                          User
                          {sortBy === 'name' && (
                            sortOrder === 'asc' ? <TrendingUp className="w-3 h-3" /> : <TrendingUp className="w-3 h-3 rotate-180" />
                          )}
                        </div>
                      </th>
                      <th className="py-3 px-4 cursor-pointer hover:bg-[#2a3441] transition-colors" onClick={() => handleSort('level')}>
                        <div className="flex items-center gap-1">
                          <Trophy className="w-4 h-4" />
                          Level
                          {sortBy === 'level' && (
                            sortOrder === 'asc' ? <TrendingUp className="w-3 h-3" /> : <TrendingUp className="w-3 h-3 rotate-180" />
                          )}
                        </div>
                      </th>
                      <th className="py-3 px-4 cursor-pointer hover:bg-[#2a3441] transition-colors" onClick={() => handleSort('xp')}>
                        <div className="flex items-center gap-1">
                          <Zap className="w-4 h-4" />
                          XP
                          {sortBy === 'xp' && (
                            sortOrder === 'asc' ? <TrendingUp className="w-3 h-3" /> : <TrendingUp className="w-3 h-3 rotate-180" />
                          )}
                        </div>
                      </th>
                      <th className="py-3 px-4">Progress</th>
                      <th className="py-3 px-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((user) => {
                      const rank = getRank(user);
                      const progress = calculateLevelProgress(user);
                      const isCurrentUser = currentUser?._id === user._id;
                      
                      return (
                        <tr 
                          key={user._id} 
                          className={`border-b border-[#2ee59d22] hover:bg-[#1a222f] transition-colors cursor-pointer ${
                            isCurrentUser ? 'bg-green-500/10 border-green-500/30' : ''
                          }`}
                          onClick={() => handleUserClick(user)}
                        >
                          <td className="py-2 px-4">
                            <div className="flex items-center gap-2">
                              {rank <= 3 ? (
                                <Trophy className={`w-4 h-4 ${rank === 1 ? 'text-yellow-400' : rank === 2 ? 'text-gray-400' : 'text-orange-600'}`} />
                              ) : (
                                <span className="w-4 h-4"></span>
                              )}
                              <span className={`font-bold ${rank <= 3 ? 'text-yellow-400' : 'text-gray-300'}`}>
                                #{rank}
                              </span>
                            </div>
                          </td>
                          <td className="py-2 px-4">
                            <div className="flex items-center gap-2">
                              <User className="w-5 h-5 text-green-300" />
                              <div>
                                <div className="font-bold text-white">{user.name}</div>
                                <div className="text-xs text-gray-400">@{user.username}</div>
                              </div>
                              {isCurrentUser && (
                                <span className="text-xs bg-green-500 text-black px-2 py-1 rounded">You</span>
                              )}
                            </div>
                          </td>
                          <td className="py-2 px-4">
                            <div className="flex items-center gap-2">
                              <Trophy className="w-5 h-5 text-green-400" />
                              <span className="text-green-400 font-bold">Level {user.level}</span>
                            </div>
                          </td>
                          <td className="py-2 px-4">
                            <div className="flex items-center gap-2">
                              <Zap className="w-5 h-5 text-yellow-400" />
                              <span className="text-yellow-400 font-bold">{user.xp?.toLocaleString()}</span>
                            </div>
                          </td>
                          <td className="py-2 px-4">
                            <div className="w-full bg-gray-700 rounded-full h-2">
                              <div 
                                className="bg-gradient-to-r from-green-400 to-blue-400 h-2 rounded-full transition-all duration-300"
                                style={{ width: `${progress}%` }}
                              ></div>
                            </div>
                            <div className="text-xs text-gray-400 mt-1">{progress.toFixed(1)}% to next level</div>
                          </td>
                          <td className="py-2 px-4">
                            <Button 
                              size="sm" 
                              variant="outline" 
                              className="text-cyan-400 hover:text-green-400"
                            >
                              View Details
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* User Details Modal */}
        {showUserDetails && selectedUser && (
          <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 p-4">
            <Card className="bg-[#232b39] border border-green-400 rounded-lg p-8 w-full max-w-md shadow-2xl">
              <CardHeader>
                <CardTitle className="text-green-400 flex items-center gap-2">
                  <User className="w-5 h-5" />
                  User Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3">
                  <User className="w-8 h-8 text-green-300" />
                  <div>
                    <div className="font-bold text-white text-lg">{selectedUser.name}</div>
                    <div className="text-gray-400">@{selectedUser.username}</div>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-[#1a2230] p-3 rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <Trophy className="w-4 h-4 text-green-400" />
                      <span className="text-sm text-gray-400">Level</span>
                    </div>
                    <div className="text-xl font-bold text-green-400">Level {selectedUser.level}</div>
                  </div>
                  
                  <div className="bg-[#1a2230] p-3 rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <Zap className="w-4 h-4 text-yellow-400" />
                      <span className="text-sm text-gray-400">XP</span>
                    </div>
                    <div className="text-xl font-bold text-yellow-400">{selectedUser.xp?.toLocaleString()}</div>
                  </div>
                  
                  <div className="bg-[#1a2230] p-3 rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <Award className="w-4 h-4 text-purple-400" />
                      <span className="text-sm text-gray-400">Rank</span>
                    </div>
                    <div className="text-xl font-bold text-purple-400">#{getRank(selectedUser)}</div>
                  </div>
                  
                  <div className="bg-[#1a2230] p-3 rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <BarChart3 className="w-4 h-4 text-blue-400" />
                      <span className="text-sm text-gray-400">Progress</span>
                    </div>
                    <div className="text-xl font-bold text-blue-400">{calculateLevelProgress(selectedUser).toFixed(1)}%</div>
                  </div>
                </div>
                
                <div className="w-full bg-gray-700 rounded-full h-3">
                  <div 
                    className="bg-gradient-to-r from-green-400 to-blue-400 h-3 rounded-full transition-all duration-300"
                    style={{ width: `${calculateLevelProgress(selectedUser)}%` }}
                  ></div>
                </div>
                <div className="text-xs text-gray-400 text-center">
                  Progress to Level {selectedUser.level + 1}
                </div>
                
                <Button 
                  onClick={() => setShowUserDetails(false)}
                  className="w-full bg-green-600 hover:bg-green-500"
                >
                  Close
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};

export default UserLevels; 