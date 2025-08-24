import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';

interface HomepageStats {
  _id?: string;
  activeHackers: number;
  labEnvironments: number;
  ctfChallenges: number;
  heroSuccessRate: number;
  activeStudents: number;
  handsOnLabs: number;
  certificatesEarned: number;
  statsSuccessRate: number;
  isEnabled: boolean;
}

const AdminHomepageStats: React.FC = () => {
  const { fetchWithAuth } = useAuth();
  const [stats, setStats] = useState<HomepageStats>({
    activeHackers: 10000,
    labEnvironments: 500,
    ctfChallenges: 1200,
    heroSuccessRate: 94,
    activeStudents: 7000,
    handsOnLabs: 350,
    certificatesEarned: 5950,
    statsSuccessRate: 65,
    isEnabled: true
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await fetchWithAuth('/api/admin/homepage-stats');
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (error) {
      console.error('Error fetching homepage stats:', error);
      alert('Failed to fetch homepage statistics');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveStats = async () => {
    setSaving(true);
    try {
      const response = await fetchWithAuth('/api/admin/homepage-stats', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(stats)
      });

      if (response.ok) {
        alert('Homepage statistics updated successfully');
      } else {
        const error = await response.json();
        alert(error.message || 'Failed to update statistics');
      }
    } catch (error) {
      console.error('Error updating homepage stats:', error);
      alert('Failed to update statistics');
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (field: keyof HomepageStats, value: number | boolean) => {
    setStats(prev => ({
      ...prev,
      [field]: value
    }));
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
        <h1 className="text-3xl font-bold text-white mb-8">Homepage Statistics Management</h1>
        
        {/* Hero Section Stats */}
        <div className="bg-[#2C2C2C] rounded-lg p-6 mb-8">
          <h2 className="text-xl font-semibold text-white mb-6">Hero Section Statistics</h2>
          <p className="text-gray-400 text-sm mb-6">These statistics appear in the main hero section of the homepage</p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Active Hackers
              </label>
              <input
                type="number"
                min="0"
                value={stats.activeHackers}
                onChange={(e) => handleInputChange('activeHackers', parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 bg-input border border-border rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <p className="text-xs text-gray-400 mt-1">Displays as "{stats.activeHackers.toLocaleString()}+ Active Hackers"</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Lab Environments
              </label>
              <input
                type="number"
                min="0"
                value={stats.labEnvironments}
                onChange={(e) => handleInputChange('labEnvironments', parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 bg-input border border-border rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <p className="text-xs text-gray-400 mt-1">Displays as "{stats.labEnvironments.toLocaleString()}+ Lab Environments"</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                CTF Challenges
              </label>
              <input
                type="number"
                min="0"
                value={stats.ctfChallenges}
                onChange={(e) => handleInputChange('ctfChallenges', parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 bg-input border border-border rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <p className="text-xs text-gray-400 mt-1">Displays as "{stats.ctfChallenges.toLocaleString()}+ CTF Challenges"</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Success Rate (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={stats.heroSuccessRate}
                onChange={(e) => handleInputChange('heroSuccessRate', parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 bg-input border border-border rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <p className="text-xs text-gray-400 mt-1">Displays as "{stats.heroSuccessRate}% Success Rate"</p>
            </div>
          </div>
        </div>

        {/* Stats Section Stats */}
        <div className="bg-[#2C2C2C] rounded-lg p-6 mb-8">
          <h2 className="text-xl font-semibold text-white mb-6">Stats Section Statistics</h2>
          <p className="text-gray-400 text-sm mb-6">These statistics appear in the "Trusted by Thousands" section</p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Active Students
              </label>
              <input
                type="number"
                min="0"
                value={stats.activeStudents}
                onChange={(e) => handleInputChange('activeStudents', parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 bg-input border border-border rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <p className="text-xs text-gray-400 mt-1">Displays as "{stats.activeStudents.toLocaleString()}+ Active Students"</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Hands-on Labs
              </label>
              <input
                type="number"
                min="0"
                value={stats.handsOnLabs}
                onChange={(e) => handleInputChange('handsOnLabs', parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 bg-input border border-border rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <p className="text-xs text-gray-400 mt-1">Displays as "{stats.handsOnLabs.toLocaleString()}+ Hands-on Labs"</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Certificates Earned
              </label>
              <input
                type="number"
                min="0"
                value={stats.certificatesEarned}
                onChange={(e) => handleInputChange('certificatesEarned', parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 bg-input border border-border rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <p className="text-xs text-gray-400 mt-1">Displays as "{stats.certificatesEarned.toLocaleString()}+ Certificates Earned"</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Success Rate (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={stats.statsSuccessRate}
                onChange={(e) => handleInputChange('statsSuccessRate', parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 bg-input border border-border rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <p className="text-xs text-gray-400 mt-1">Displays as "{stats.statsSuccessRate}% Success Rate"</p>
            </div>
          </div>
        </div>

        {/* Settings */}
        <div className="bg-[#2C2C2C] rounded-lg p-6 mb-8">
          <h2 className="text-xl font-semibold text-white mb-6">Display Settings</h2>
          
          <div className="flex items-center">
            <input
              type="checkbox"
              id="isEnabled"
              checked={stats.isEnabled}
              onChange={(e) => handleInputChange('isEnabled', e.target.checked)}
              className="w-4 h-4 text-primary bg-input border-border rounded focus:ring-primary"
            />
            <label htmlFor="isEnabled" className="ml-2 text-sm font-medium text-gray-300">
              Enable Homepage Statistics Display
            </label>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end">
          <button
            onClick={handleSaveStats}
            disabled={saving}
            className="px-6 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          >
            {saving ? 'Saving...' : 'Save Statistics'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminHomepageStats;
