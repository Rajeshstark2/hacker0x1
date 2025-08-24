import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  PencilIcon as Pencil,
  TrophyIcon as Trophy,
  BoltIcon as Zap,
  UserIcon as User,
  MagnifyingGlassIcon as Search,
  ArrowsPointingOutIcon as Target,
  ChartBarIcon as BarChart3,
  CogIcon as Settings,
  UsersIcon as Users,
  StarIcon as Star
} from '@heroicons/react/24/outline';

const API_BASE = '/api/admin';

const AdminXP = () => {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [editId, setEditId] = useState(null);
  const [editXP, setEditXP] = useState('');
  const [editLevel, setEditLevel] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  
  // Level Management States
  const [levelConfig, setLevelConfig] = useState({
    xpPerLevel: 1000,
    maxLevel: 100,
    levelMultiplier: 1.2
  });
  const [bulkOperation, setBulkOperation] = useState({
    type: 'level',
    value: '',
    selectedUsers: []
  });
  const [showLevelConfig, setShowLevelConfig] = useState(false);
  const [showBulkOperations, setShowBulkOperations] = useState(false);

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const fetchLeaderboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/xp-leaderboard`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (!res.ok) throw new Error('Failed to fetch leaderboard');
      const data = await res.json();
      setUsers(data);
    } catch (err) {
      setError('Could not load leaderboard.');
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = users.filter(
    u => u.name.toLowerCase().includes(search.toLowerCase()) ||
         u.username.toLowerCase().includes(search.toLowerCase())
  );

  // Level Management Functions
  const calculateLevelFromXP = (xp) => {
    const { xpPerLevel, levelMultiplier } = levelConfig;
    let level = 1;
    let requiredXP = xpPerLevel;
    
    while (xp >= requiredXP && level < levelConfig.maxLevel) {
      xp -= requiredXP;
      level++;
      requiredXP = Math.floor(requiredXP * levelMultiplier);
    }
    
    return level;
  };

  const calculateXPForLevel = (level) => {
    const { xpPerLevel, levelMultiplier } = levelConfig;
    let totalXP = 0;
    let requiredXP = xpPerLevel;
    
    for (let i = 1; i < level; i++) {
      totalXP += requiredXP;
      requiredXP = Math.floor(requiredXP * levelMultiplier);
    }
    
    return totalXP;
  };

  const autoAssignLevels = async () => {
    setSaving(true);
    setError('');
    try {
      const updates = users.map(user => ({
        userId: user._id,
        level: calculateLevelFromXP(user.xp || 0)
      }));

      // Update each user's level
      for (const update of updates) {
        await fetch(`${API_BASE}/user/${update.userId}/xp`, {
          method: 'PUT',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          },
          body: JSON.stringify({ 
            xp: users.find(u => u._id === update.userId).xp,
            level: update.level 
          })
        });
      }
      
      await fetchLeaderboard();
    } catch (err) {
      setError('Could not auto-assign levels.');
    } finally {
      setSaving(false);
    }
  };

  const bulkUpdateLevels = async () => {
    if (bulkOperation.selectedUsers.length === 0) {
      setError('Please select users for bulk operation.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      for (const userId of bulkOperation.selectedUsers) {
        const user = users.find(u => u._id === userId);
        if (user) {
          await fetch(`${API_BASE}/user/${userId}/xp`, {
            method: 'PUT',
            headers: { 
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ 
              xp: user.xp,
              level: Number(bulkOperation.value)
            })
          });
        }
      }
      
      await fetchLeaderboard();
      setBulkOperation({ type: 'level', value: '', selectedUsers: [] });
      setShowBulkOperations(false);
    } catch (err) {
      setError('Could not perform bulk level update.');
    } finally {
      setSaving(false);
    }
  };

  const toggleUserSelection = (userId) => {
    setBulkOperation(prev => ({
      ...prev,
      selectedUsers: prev.selectedUsers.includes(userId)
        ? prev.selectedUsers.filter(id => id !== userId)
        : [...prev.selectedUsers, userId]
    }));
  };

  const selectAllUsers = () => {
    setBulkOperation(prev => ({
      ...prev,
      selectedUsers: filteredUsers.map(u => u._id)
    }));
  };

  const clearSelection = () => {
    setBulkOperation(prev => ({
      ...prev,
      selectedUsers: []
    }));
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

  const startEdit = (user) => {
    setEditId(user._id);
    setEditXP(user.xp?.toString() || '');
    setEditLevel(user.level?.toString() || '');
  };

  const saveEdit = async (user) => {
    setSaving(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/user/${user._id}/xp`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ xp: Number(editXP), level: Number(editLevel) })
      });
      if (!res.ok) throw new Error('Failed to update XP/level');
      await fetchLeaderboard();
      setEditId(null);
    } catch (err) {
      setError('Could not update user XP/level.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen pt-20 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <Card className="mb-8 bg-[#2C2C2C] border-cyber-green/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-cyber-green font-mono">
              <Trophy className="w-6 h-6" /> ⚡ XP & Level Management System
            </CardTitle>
          </CardHeader>
        </Card>

        {/* Level Management Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Level Configuration */}
          <Card className="bg-[#2C2C2C] border-cyber-green/30">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-cyber-green font-mono">
                <Settings className="w-5 h-5" /> Level Configuration
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm text-cyber-green font-mono">XP per Level</label>
                <Input
                  type="number"
                  value={levelConfig.xpPerLevel}
                  onChange={(e) => setLevelConfig(prev => ({ ...prev, xpPerLevel: Number(e.target.value) }))}
                  className="mt-1 bg-[#1A1A1A] border-cyber-green/50 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-sm text-cyber-green font-mono">Max Level</label>
                <Input
                  type="number"
                  value={levelConfig.maxLevel}
                  onChange={(e) => setLevelConfig(prev => ({ ...prev, maxLevel: Number(e.target.value) }))}
                  className="mt-1 bg-[#1A1A1A] border-cyber-green/50 text-white font-mono"
                />
              </div>
              <div>
                <label className="text-sm text-cyber-green font-mono">Level Multiplier</label>
                <Input
                  type="number"
                  step="0.1"
                  value={levelConfig.levelMultiplier}
                  onChange={(e) => setLevelConfig(prev => ({ ...prev, levelMultiplier: Number(e.target.value) }))}
                  className="mt-1 bg-[#1A1A1A] border-cyber-green/50 text-white font-mono"
                />
              </div>
              <Button 
                onClick={autoAssignLevels}
                disabled={saving}
                className="w-full bg-blue-600 hover:bg-blue-500"
              >
                {saving ? 'Updating...' : 'Auto-Assign Levels'}
              </Button>
            </CardContent>
          </Card>

          {/* Level Analytics */}
          <Card className="border-purple-400/30">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-purple-400">
                <BarChart3 className="w-5 h-5" /> Level Analytics
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-400">Average Level:</span>
                <span className="text-purple-400 font-bold">{averageLevel}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Max Level:</span>
                <span className="text-green-400 font-bold">{maxLevel}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Min Level:</span>
                <span className="text-yellow-400 font-bold">{minLevel}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Total Users:</span>
                <span className="text-blue-400 font-bold">{users.length}</span>
              </div>
              <div className="mt-4">
                <div className="text-sm text-gray-400 mb-2">Level Distribution (Top 5)</div>
                {Object.entries(levelDistribution)
                  .sort(([,a], [,b]) => (b as number) - (a as number))
                  .slice(0, 5)
                  .map(([level, count]) => (
                    <div key={level} className="flex justify-between text-sm">
                      <span className="text-gray-300">Level {level}:</span>
                      <span className="text-purple-400">{count as number} users</span>
                    </div>
                  ))
                }
              </div>
            </CardContent>
          </Card>

          {/* Bulk Operations */}
          <Card className="border-orange-400/30">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-orange-400">
                <Users className="w-5 h-5" /> Bulk Operations
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button 
                onClick={() => setShowBulkOperations(!showBulkOperations)}
                variant="outline"
                className="w-full"
              >
                {showBulkOperations ? 'Hide' : 'Show'} Bulk Operations
              </Button>
              
              {showBulkOperations && (
                <div className="space-y-3">
                  <div>
                    <label className="text-sm text-gray-400">Set Level to:</label>
                    <Input
                      type="number"
                      value={bulkOperation.value}
                      onChange={(e) => setBulkOperation(prev => ({ ...prev, value: e.target.value }))}
                      placeholder="Enter level"
                      className="mt-1"
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      onClick={selectAllUsers}
                      size="sm"
                      variant="outline"
                      className="flex-1"
                    >
                      Select All
                    </Button>
                    <Button 
                      onClick={clearSelection}
                      size="sm"
                      variant="outline"
                      className="flex-1"
                    >
                      Clear
                    </Button>
                  </div>
                  <div className="text-sm text-gray-400">
                    Selected: {bulkOperation.selectedUsers.length} users
                  </div>
                  <Button 
                    onClick={bulkUpdateLevels}
                    disabled={saving || bulkOperation.selectedUsers.length === 0}
                    className="w-full bg-orange-600 hover:bg-orange-500"
                  >
                    {saving ? 'Updating...' : 'Update Selected Users'}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* XP Leaderboard */}
        <Card className="mb-8 border-green-400/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-green-400">
              <Trophy className="w-6 h-6" /> XP Leaderboard & Management
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4 mb-6">
              <div className="relative w-full max-w-xs">
                <Input
                  placeholder="Search users..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="pl-10"
                />
                <Search className="absolute left-2 top-2.5 w-5 h-5 text-gray-400" />
              </div>
              {showBulkOperations && (
                <div className="text-sm text-gray-400">
                  {bulkOperation.selectedUsers.length} selected
                </div>
              )}
            </div>
            {loading ? (
              <div className="text-cyber-green font-mono py-8 text-center">Loading leaderboard...</div>
            ) : error ? (
              <div className="text-red-400 font-mono py-8 text-center">{error}</div>
            ) : (
              <div className="overflow-x-auto rounded-lg shadow">
                <div className="min-w-[800px]">
                  <table className="w-full bg-[#2C2C2C] text-left rounded-lg">
                  <thead>
                    <tr className="text-cyber-green text-xs uppercase">
                      <th className="py-3 px-4">#</th>
                      {showBulkOperations && (
                        <th className="py-3 px-4">
                          <input
                            type="checkbox"
                            checked={bulkOperation.selectedUsers.length === filteredUsers.length && filteredUsers.length > 0}
                            onChange={(e) => e.target.checked ? selectAllUsers() : clearSelection()}
                            className="rounded border-gray-400"
                          />
                        </th>
                      )}
                      <th className="py-3 px-4">User</th>
                      <th className="py-3 px-4">Username</th>
                      <th className="py-3 px-4">XP</th>
                      <th className="py-3 px-4">Level</th>
                      <th className="py-3 px-4">XP to Next</th>
                      <th className="py-3 px-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((user, idx) => {
                      const currentLevel = user.level || 1;
                      const xpForNextLevel = calculateXPForLevel(currentLevel + 1);
                      const xpToNext = Math.max(0, xpForNextLevel - (user.xp || 0));
                      const isSelected = bulkOperation.selectedUsers.includes(user._id);
                      
                      return (
                      <tr key={user._id} className="border-b border-[#2ee59d22] hover:bg-[#1a222f] transition">
                        <td className="py-2 px-4 font-mono text-green-400">{idx + 1}</td>
                          {showBulkOperations && (
                            <td className="py-2 px-4">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleUserSelection(user._id)}
                                className="rounded border-gray-400"
                              />
                            </td>
                          )}
                        <td className="py-2 px-4 flex items-center gap-2">
                          <User className="w-5 h-5 text-green-300" />
                          <span className="font-bold text-white">{user.name}</span>
                        </td>
                        <td className="py-2 px-4 text-gray-300 font-mono">@{user.username}</td>
                        <td className="py-2 px-4">
                          {editId === user._id ? (
                            <Input
                              type="number"
                              value={editXP}
                              onChange={e => setEditXP(e.target.value)}
                              className="w-20 text-yellow-400 font-bold"
                              disabled={saving}
                            />
                          ) : (
                              <span className="text-yellow-400 font-bold flex items-center gap-1">
                                <Zap className="w-4 h-4" />{user.xp}
                              </span>
                          )}
                        </td>
                        <td className="py-2 px-4">
                          {editId === user._id ? (
                            <Input
                              type="number"
                              value={editLevel}
                              onChange={e => setEditLevel(e.target.value)}
                              className="w-16 text-green-400 font-bold"
                              disabled={saving}
                            />
                          ) : (
                              <span className="text-green-400 font-bold flex items-center gap-1">
                                <Trophy className="w-4 h-4" />{user.level}
                              </span>
                          )}
                        </td>
                          <td className="py-2 px-4 text-gray-400 font-mono text-sm">
                            {xpToNext > 0 ? xpToNext : 'Max Level'}
                          </td>
                        <td className="py-2 px-4">
                          {editId === user._id ? (
                            <div className="flex gap-2">
                              <Button size="sm" className="bg-green-600 hover:bg-green-500 text-white px-3 py-1" onClick={() => saveEdit(user)} disabled={saving}>Save</Button>
                              <Button size="sm" variant="outline" className="px-3 py-1" onClick={() => setEditId(null)} disabled={saving}>Cancel</Button>
                            </div>
                          ) : (
                            <Button size="sm" variant="outline" className="px-3 py-1" onClick={() => startEdit(user)}>
                              <Pencil className="w-4 h-4 mr-1" /> Edit
                            </Button>
                          )}
                        </td>
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminXP; 