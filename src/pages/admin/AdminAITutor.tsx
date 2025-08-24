import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';

interface AITutorSettings {
  _id?: string;
  freeQueriesPerDay: number;
  queriesPerCube: number;
  isEnabled: boolean;
}

interface AITutorStats {
  totalFreeQueries: number;
  totalPaidQueries: number;
  totalQueries: number;
  totalCubesSpent: number;
  uniqueUsers: number;
  dailyUsage: Array<{
    _id: string;
    freeQueries: number;
    paidQueries: number;
    cubesSpent: number;
    users: string[];
  }>;
  topUsers: Array<{
    _id: string;
    totalQueries: number;
    cubesSpent: number;
    user: {
      name: string;
      username: string;
      email: string;
    };
  }>;
}

const AdminAITutor: React.FC = () => {
  const { fetchWithAuth } = useAuth();
  const [settings, setSettings] = useState<AITutorSettings>({
    freeQueriesPerDay: 3,
    queriesPerCube: 1,
    isEnabled: true
  });
  const [stats, setStats] = useState<AITutorStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [fixingCubes, setFixingCubes] = useState(false);

  useEffect(() => {
    fetchSettings();
    fetchStats();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await fetchWithAuth('/api/admin/ai-tutor-settings');
      if (response.ok) {
        const data = await response.json();
        setSettings(data);
      }
    } catch (error) {
      console.error('Error fetching AI tutor settings:', error);
      alert('Failed to fetch AI tutor settings');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetchWithAuth('/api/admin/ai-tutor-stats');
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (error) {
      console.error('Error fetching AI tutor stats:', error);
    }
  };

  const handleSaveSettings = async () => {
    setSaving(true);
    try {
      const response = await fetchWithAuth('/api/admin/ai-tutor-settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(settings)
      });

      if (response.ok) {
        alert('AI tutor settings updated successfully');
        fetchStats(); // Refresh stats after settings change
      } else {
        const error = await response.json();
        alert(error.message || 'Failed to update settings');
      }
    } catch (error) {
      console.error('Error updating AI tutor settings:', error);
      alert('Failed to update settings');
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (field: keyof AITutorSettings, value: number | boolean) => {
    setSettings(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleFixFractionalCubes = async () => {
    setFixingCubes(true);
    try {
      const response = await fetchWithAuth('/api/admin/fix-fractional-cubes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.fixedCount > 0) {
          alert(`Successfully fixed ${data.fixedCount} user accounts with fractional cubes!\n\nFixed users:\n${data.fixedUsers.map(u => `${u.username}: ${u.originalCubes} → ${u.roundedCubes}`).join('\n')}`);
        } else {
          alert('No fractional cubes found. All user accounts already have whole number cube balances.');
        }
      } else {
        const error = await response.json();
        alert(error.message || 'Failed to fix fractional cubes');
      }
    } catch (error) {
      console.error('Error fixing fractional cubes:', error);
      alert('Failed to fix fractional cubes');
    } finally {
      setFixingCubes(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-6">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold text-white mb-8">AI Tutor Management</h1>
        
        {/* Settings Card */}
        <div className="bg-[#2C2C2C] rounded-lg p-6 mb-8">
          <h2 className="text-xl font-semibold text-white mb-6">AI Tutor Settings</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Free Queries Per Day
              </label>
              <input
                type="number"
                min="0"
                value={settings.freeQueriesPerDay}
                onChange={(e) => handleInputChange('freeQueriesPerDay', parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 bg-input border border-border rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <p className="text-xs text-gray-400 mt-1">Number of free queries each user gets per day</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Queries Per Cube
              </label>
              <input
                type="number"
                min="1"
                value={settings.queriesPerCube}
                onChange={(e) => handleInputChange('queriesPerCube', parseInt(e.target.value) || 1)}
                className="w-full px-3 py-2 bg-input border border-border rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <p className="text-xs text-gray-400 mt-1">How many queries users get per cube spent</p>
            </div>

            <div className="flex items-center">
              <input
                type="checkbox"
                id="isEnabled"
                checked={settings.isEnabled}
                onChange={(e) => handleInputChange('isEnabled', e.target.checked)}
                className="w-4 h-4 text-primary bg-input border-border rounded focus:ring-primary"
              />
              <label htmlFor="isEnabled" className="ml-2 text-sm font-medium text-gray-300">
                Enable AI Tutor Service
              </label>
            </div>
          </div>

          <div className="mt-6 flex gap-4">
            <button
              onClick={handleSaveSettings}
              disabled={saving}
              className="px-6 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
            >
              {saving ? 'Saving...' : 'Save Settings'}
            </button>

            <button
              onClick={handleFixFractionalCubes}
              disabled={fixingCubes}
              className="px-6 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
            >
              {fixingCubes ? 'Fixing...' : 'Fix Fractional Cubes'}
            </button>
          </div>
        </div>

        {/* Statistics Card */}
        {stats && (
          <div className="bg-[#2C2C2C] rounded-lg p-6">
            <h2 className="text-xl font-semibold text-white mb-6">Usage Statistics</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
              <div className="bg-gray-700 p-4 rounded-lg">
                <h3 className="text-sm font-medium text-gray-300">Total Queries</h3>
                <p className="text-2xl font-bold text-white">{stats.totalQueries}</p>
              </div>
              <div className="bg-gray-700 p-4 rounded-lg">
                <h3 className="text-sm font-medium text-gray-300">Free Queries</h3>
                <p className="text-2xl font-bold text-green-400">{stats.totalFreeQueries}</p>
              </div>
              <div className="bg-gray-700 p-4 rounded-lg">
                <h3 className="text-sm font-medium text-gray-300">Paid Queries</h3>
                <p className="text-2xl font-bold text-blue-400">{stats.totalPaidQueries}</p>
              </div>
              <div className="bg-gray-700 p-4 rounded-lg">
                <h3 className="text-sm font-medium text-gray-300">Cubes Spent</h3>
                <p className="text-2xl font-bold text-yellow-400">{stats.totalCubesSpent}</p>
              </div>
              <div className="bg-gray-700 p-4 rounded-lg">
                <h3 className="text-sm font-medium text-gray-300">Active Users</h3>
                <p className="text-2xl font-bold text-purple-400">{stats.uniqueUsers}</p>
              </div>
            </div>

            {/* Top Users */}
            {stats.topUsers.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold text-white mb-4">Top Users</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left text-gray-300">
                    <thead className="text-xs text-gray-400 uppercase bg-gray-700">
                      <tr>
                        <th className="px-6 py-3">User</th>
                        <th className="px-6 py-3">Total Queries</th>
                        <th className="px-6 py-3">Cubes Spent</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.topUsers.map((user, index) => (
                        <tr key={user._id} className="bg-gray-800 border-b border-gray-700">
                          <td className="px-6 py-4">
                            <div>
                              <div className="font-medium text-white">{user.user.name}</div>
                              <div className="text-gray-400">@{user.user.username}</div>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-white">{user.totalQueries}</td>
                          <td className="px-6 py-4 text-yellow-400">{user.cubesSpent}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminAITutor;
