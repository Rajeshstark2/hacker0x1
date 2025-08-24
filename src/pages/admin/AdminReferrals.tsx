import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { 
  FaCrown, FaUsers, FaCube, FaChartLine, FaDownload, FaFilter, 
  FaSearch, FaEye, FaEdit, FaTrash, FaCheckCircle, FaTimesCircle,
  FaClock, FaTrophy, FaMedal, FaStar, FaShieldAlt, FaRocket,
  FaCalendarAlt, FaMapMarkerAlt, FaEnvelope, FaPhone, FaGlobe
} from 'react-icons/fa';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';

interface ReferralAnalytics {
  totalReferrals: number;
  totalCubesAwarded: number;
  activeReferrers: number;
  conversionRate: number;
  avgReferralsPerUser: number;
  topReferrer: {
    name: string;
    referrals: number;
    cubesEarned: number;
  };
  monthlyGrowth: number;
  pendingReferrals: number;
}

interface ReferralActivity {
  id: string;
  referrer: string;
  referredUser: string;
  status: 'success' | 'pending' | 'flagged';
  cubesEarned: number;
  timestamp: string;
  location?: string;
  ipAddress?: string;
}

const AdminReferrals: React.FC = () => {
  const { toast } = useToast();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [sortBy, setSortBy] = useState('referrals');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [userDetailsOpen, setUserDetailsOpen] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [tiers, setTiers] = useState<any[]>([]);
  const [tiersLoading, setTiersLoading] = useState(false);
  const [tierDialogOpen, setTierDialogOpen] = useState(false);
  const [editingTier, setEditingTier] = useState<any>(null);
  const [tierForm, setTierForm] = useState({ name: '', referralsRequired: '', cubesReward: '', order: '' });
  const [referralConfig, setReferralConfig] = useState({ cubesForNewUser: 100, cubesForReferrer: 200 });
  const [configLoading, setConfigLoading] = useState(false);
  const { fetchWithAuth } = useAuth();
  const [referralCubes, setReferralCubes] = useState(10);
  const [savingReferralCubes, setSavingReferralCubes] = useState(false);
  const [referralCubesMsg, setReferralCubesMsg] = useState('');
  const [tierFormError, setTierFormError] = useState('');

  useEffect(() => {
    loadUsers();
    loadTiers();
    setConfigLoading(true);
    fetchWithAuth('/api/admin/referral-config')
      .then(async res => {
        const data = await res.json();
        setReferralConfig(data);
      })
      .catch(() => toast({ title: 'Error', description: 'Failed to load referral config', variant: 'destructive' }))
      .finally(() => setConfigLoading(false));
    fetchWithAuth('/api/admin/referral-cubes')
      .then(res => res.json())
      .then(data => setReferralCubes(data.cubesForReferrer))
      .catch(() => {});
  }, []);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await fetchWithAuth('/api/users');
      const data = await res.json();
      setUsers(data);
    } catch (err) {
      setError('Failed to load users');
      toast({
        title: "Error",
        description: "Failed to load referral data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const loadTiers = async () => {
    setTiersLoading(true);
    try {
      const res = await fetchWithAuth('/api/admin/referral-tiers');
      const data = await res.json();
      setTiers(data);
    } catch (err) {
      toast({ title: 'Error', description: 'Failed to load tiers', variant: 'destructive' });
    } finally {
      setTiersLoading(false);
    }
  };

  // Analytics calculations
  const analytics: ReferralAnalytics = {
    totalReferrals: users.reduce((sum, u) => sum + (u.referralStats?.totalReferrals || 0), 0),
    totalCubesAwarded: users.reduce((sum, u) => sum + (u.referralStats?.cubesEarned || 0), 0),
    activeReferrers: users.filter(u => u.referralStats?.totalReferrals > 0).length,
    conversionRate: users.length > 0 ? Math.round((users.filter(u => u.referralStats?.totalReferrals > 0).length / users.length) * 100) : 0,
    avgReferralsPerUser: users.length > 0 ? Math.round((users.reduce((sum, u) => sum + (u.referralStats?.totalReferrals || 0), 0) / users.length) * 100) / 100 : 0,
    topReferrer: (() => {
      const topUser = users.reduce((max, u) => 
        (u.referralStats?.totalReferrals || 0) > (max.referralStats?.totalReferrals || 0) ? u : max
      , users[0] || {});
      return {
        name: topUser?.name || topUser?.username || 'None',
        referrals: topUser?.referralStats?.totalReferrals || 0,
        cubesEarned: topUser?.referralStats?.cubesEarned || 0
      };
    })(),
    monthlyGrowth: 15, // Mock data - would come from backend
    pendingReferrals: users.reduce((sum, u) => sum + (u.referralStats?.pendingReferrals || 0), 0)
  };

  // Filtered and sorted users
  const filteredUsers = users
    .filter(user => {
      const matchesSearch = (user.name || user.username || user.email || user.referralCode || '')
        .toLowerCase()
        .includes(searchTerm.toLowerCase());
      
      const matchesStatus = filterStatus === 'all' || 
        (filterStatus === 'active' && user.referralStats?.totalReferrals > 0) ||
        (filterStatus === 'inactive' && user.referralStats?.totalReferrals === 0);
      
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      let aValue, bValue;
      
      switch (sortBy) {
        case 'referrals':
          aValue = a.referralStats?.totalReferrals || 0;
          bValue = b.referralStats?.totalReferrals || 0;
          break;
        case 'cubes':
          aValue = a.referralStats?.cubesEarned || 0;
          bValue = b.referralStats?.cubesEarned || 0;
          break;
        case 'name':
          aValue = (a.name || a.username || '').toLowerCase();
          bValue = (b.name || b.username || '').toLowerCase();
          break;
        case 'date':
          aValue = new Date(a.createdAt || 0).getTime();
          bValue = new Date(b.createdAt || 0).getTime();
          break;
        default:
          aValue = a.referralStats?.totalReferrals || 0;
          bValue = b.referralStats?.totalReferrals || 0;
      }
      
      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

  const topReferrers = [...users]
    .filter(u => u.referralStats?.totalReferrals > 0)
    .sort((a, b) => (b.referralStats?.totalReferrals || 0) - (a.referralStats?.totalReferrals || 0))
    .slice(0, 10);

  const getBadgeIcon = (referrals: number) => {
    if (referrals >= 25) return <FaCrown className="text-yellow-400" />;
    if (referrals >= 10) return <FaMedal className="text-gray-300" />;
    if (referrals >= 5) return <FaStar className="text-yellow-600" />;
    return <FaShieldAlt className="text-green-400" />;
  };

  const getTierBadge = (referrals: number) => {
    if (referrals >= 25) return { name: 'Gold', color: 'bg-yellow-600', icon: '🥇' };
    if (referrals >= 10) return { name: 'Silver', color: 'bg-gray-400', icon: '🥈' };
    if (referrals >= 5) return { name: 'Bronze', color: 'bg-orange-600', icon: '🥉' };
    return { name: 'Novice', color: 'bg-green-600', icon: '🛡️' };
  };

  const exportData = async (format: 'csv' | 'json') => {
    setExportLoading(true);
    try {
      const data = filteredUsers.map(user => ({
        name: user.name || user.username,
        email: user.email,
        referralCode: user.referralCode,
        totalReferrals: user.referralStats?.totalReferrals || 0,
        cubesEarned: user.referralStats?.cubesEarned || 0,
        referredUsers: user.referralStats?.referrals?.join(', ') || '',
        joinedDate: new Date(user.createdAt).toLocaleDateString(),
        tier: getTierBadge(user.referralStats?.totalReferrals || 0).name
      }));

      if (format === 'csv') {
        const headers = Object.keys(data[0]).join(',');
        const rows = data.map(row => Object.values(row).map(v => `"${v}"`).join(','));
        const csv = [headers, ...rows].join('\n');
        
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `referral-analytics-${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
      } else {
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `referral-analytics-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        window.URL.revokeObjectURL(url);
      }

      toast({
        title: "Export Successful",
        description: `Referral data exported as ${format.toUpperCase()}`,
      });
    } catch (err) {
      toast({
        title: "Export Failed",
        description: "Failed to export data",
        variant: "destructive",
      });
    } finally {
      setExportLoading(false);
    }
  };

  const openAddTier = () => {
    setEditingTier(null);
    setTierForm({ name: '', referralsRequired: '', cubesReward: '', order: '' });
    setTierDialogOpen(true);
  };
  const openEditTier = (tier: any) => {
    setEditingTier(tier);
    setTierForm({
      name: tier.name,
      referralsRequired: tier.referralsRequired,
      cubesReward: tier.cubesReward,
      order: tier.order || ''
    });
    setTierDialogOpen(true);
  };
  const handleTierFormChange = (e: any) => {
    setTierForm({ ...tierForm, [e.target.name]: e.target.value });
  };
  const handleTierSubmit = async (e: any) => {
    e.preventDefault();
    setTierFormError('');
    // Frontend validation
    if (!tierForm.name || tierForm.referralsRequired === '' || tierForm.cubesReward === '' || tierForm.order === '') {
      setTierFormError('All fields are required.');
      return;
    }
    // Convert to numbers
    const referralsRequired = Number(tierForm.referralsRequired);
    const cubesReward = Number(tierForm.cubesReward);
    const order = Number(tierForm.order);

    if (isNaN(referralsRequired) || referralsRequired < 1) {
      setTierFormError('Referrals Required must be a positive number.');
      return;
    }
    if (isNaN(cubesReward) || cubesReward < 1) {
      setTierFormError('Cubes Reward must be a positive number.');
      return;
    }
    if (isNaN(order) || order < 0) {
      setTierFormError('Order must be a non-negative number.');
      return;
    }
    try {
      const body = {
        name: tierForm.name,
        referralsRequired,
        cubesReward,
        order
      };
      let res;
      if (editingTier) {
        res = await fetchWithAuth('/api/admin/referral-tiers/' + editingTier._id, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });
      } else {
        res = await fetchWithAuth('/api/admin/referral-tiers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });
      }
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || 'Failed to save tier');
      }
      toast({ title: editingTier ? 'Tier updated' : 'Tier added' });
      setTierDialogOpen(false);
      loadTiers();
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
  };
  const handleDeleteTier = async (tier: any) => {
    if (!window.confirm('Delete this tier?')) return;
    try {
      await fetchWithAuth('/api/admin/referral-tiers/' + tier._id, {
        method: 'DELETE'
      });
      toast({ title: 'Tier deleted' });
      loadTiers();
    } catch (err) {
      toast({ title: 'Error', description: 'Failed to delete tier', variant: 'destructive' });
    }
  };

  const handleConfigChange = (e: any) => {
    setReferralConfig({ ...referralConfig, [e.target.name]: e.target.value });
  };
  const saveReferralConfig = async () => {
    setConfigLoading(true);
    try {
      await fetchWithAuth('/api/admin/referral-config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          cubesForNewUser: Number(referralConfig.cubesForNewUser),
          cubesForReferrer: Number(referralConfig.cubesForReferrer)
        })
      });
      toast({ title: 'Referral config updated' });
    } catch {
      toast({ title: 'Error', description: 'Failed to update referral config', variant: 'destructive' });
    } finally {
      setConfigLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen p-6 flex items-center justify-center">
        <div className="text-cyber-green text-xl font-mono">Loading referral analytics...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-cyber-green mb-2 font-mono text-center section-header">
          <FaChartLine className="inline mr-3" />
          Referral Analytics Dashboard
        </h1>
        <p className="text-gray-400 text-center font-mono">
          Comprehensive referral system management and analytics
        </p>
      </div>

      <div className="bg-[#2C2C2C] border border-cyber-green/30 rounded-xl p-6 flex flex-col md:flex-row items-center justify-between gap-4 mb-8 shadow">
        <div>
          <div className="text-cyber-green font-mono font-bold text-lg mb-1">Cubes for Referrer</div>
          <div className="text-xs text-gray-400 mb-2">This value is given to the referrer when a new user signs up with their code.</div>
        </div>
        <form
          className="flex items-center gap-2"
          onSubmit={async e => {
            e.preventDefault();
            setSavingReferralCubes(true);
            setReferralCubesMsg('');
            try {
              await fetchWithAuth('/api/admin/referral-cubes', {
                method: 'PUT',
                headers: {
                  'Content-Type': 'application/json'
                },
                body: JSON.stringify({ cubesForReferrer: referralCubes })
              });
              const res = await fetchWithAuth('/api/admin/referral-cubes');
              const data = await res.json();
              setReferralCubes(data.cubesForReferrer);
              setReferralCubesMsg('Saved!');
            } catch {
              setReferralCubesMsg('Failed to save');
            } finally {
              setSavingReferralCubes(false);
            }
          }}
        >
          <input
            type="number"
            min="0"
            value={referralCubes}
            onChange={e => setReferralCubes(Number(e.target.value))}
            className="w-24 px-3 py-2 rounded-lg bg-[#1A1A1A] border border-cyber-green/50 text-cyber-green font-mono text-lg text-center mr-2 focus:outline-none focus:ring-2 focus:ring-cyber-green"
          />
          <button type="submit" className="px-4 py-2 rounded-lg bg-cyber-green text-black font-mono font-bold hover:bg-cyber-green/80 transition" disabled={savingReferralCubes}>
            {savingReferralCubes ? 'Saving...' : 'Save'}
          </button>
          {referralCubesMsg && <span className="ml-2 text-cyber-green font-mono">{referralCubesMsg}</span>}
        </form>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-5 bg-[#2C2C2C] border border-cyber-green/30 mb-6">
          <TabsTrigger value="overview" className="text-cyber-green font-mono">Overview</TabsTrigger>
          <TabsTrigger value="users" className="text-cyber-green font-mono">Users</TabsTrigger>
          <TabsTrigger value="tiers" className="text-cyber-green font-mono">Tiers</TabsTrigger>
          <TabsTrigger value="analytics" className="text-cyber-green font-mono">Analytics</TabsTrigger>
          <TabsTrigger value="settings" className="text-cyber-green font-mono">Settings</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="bg-[#2C2C2C] border-cyber-green/30">
              <CardHeader className="pb-2">
                <CardTitle className="text-cyber-green text-sm flex items-center gap-2 font-mono">
                  <FaUsers /> Total Referrals
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-cyber-green">{analytics.totalReferrals}</div>
                <div className="text-xs text-gray-400 mt-1">Across all users</div>
              </CardContent>
            </Card>

            <Card className="bg-[#2C2C2C] border-cyber-green/30">
              <CardHeader className="pb-2">
                <CardTitle className="text-cyan-400 text-sm flex items-center gap-2 font-mono">
                  <FaCube /> Cubes Awarded
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-cyan-400">{analytics.totalCubesAwarded}</div>
                <div className="text-xs text-gray-400 mt-1">Total rewards distributed</div>
              </CardContent>
            </Card>

            <Card className="bg-[#2C2C2C] border-cyber-green/30">
              <CardHeader className="pb-2">
                <CardTitle className="text-yellow-400 text-sm flex items-center gap-2 font-mono">
                  <FaTrophy /> Active Referrers
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-yellow-400">{analytics.activeReferrers}</div>
                <div className="text-xs text-gray-400 mt-1">{analytics.conversionRate}% of users</div>
              </CardContent>
            </Card>

            <Card className="bg-[#232b39] border-purple-400">
              <CardHeader className="pb-2">
                <CardTitle className="text-purple-400 text-sm flex items-center gap-2">
                  <FaRocket /> Avg Per User
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-purple-400">{analytics.avgReferralsPerUser}</div>
                <div className="text-xs text-gray-400 mt-1">Referrals per user</div>
              </CardContent>
            </Card>
          </div>

          {/* Top Referrers */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="bg-[#2C2C2C] border-cyber-green/30">
              <CardHeader>
                <CardTitle className="text-cyber-green flex items-center gap-2 font-mono">
                  <FaCrown /> Top Referrers
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {topReferrers.slice(0, 5).map((user, index) => {
                    const tier = getTierBadge(user.referralStats?.totalReferrals || 0);
                    return (
                      <div key={user._id} className="flex items-center gap-3 bg-black rounded-lg p-3 border border-gray-700">
                        <div className="flex items-center gap-2">
                          <span className="text-xl font-bold text-yellow-300 w-6 text-center">
                            {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}`}
                          </span>
                          {getBadgeIcon(user.referralStats?.totalReferrals || 0)}
                        </div>
                        <div className="flex-1">
                          <div className="font-mono text-green-300 font-bold">{user.name || user.username}</div>
                          <div className="text-xs text-gray-400">@{user.username}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-green-400 font-bold">{user.referralStats?.totalReferrals || 0} referrals</div>
                          <div className="text-cyan-300 text-sm flex items-center gap-1">
                            <FaCube /> {user.referralStats?.cubesEarned || 0}
                          </div>
                        </div>
                        <Badge className={tier.color}>{tier.icon} {tier.name}</Badge>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <Card className="bg-[#2C2C2C] border-cyber-green/30">
              <CardHeader>
                <CardTitle className="text-cyber-green flex items-center gap-2 font-mono">
                  <FaChartLine /> Quick Stats
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Conversion Rate</span>
                    <span className="text-green-400 font-bold">{analytics.conversionRate}%</span>
                  </div>
                  <Progress value={analytics.conversionRate} className="h-2" />
                  
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Monthly Growth</span>
                    <span className="text-blue-400 font-bold">+{analytics.monthlyGrowth}%</span>
                  </div>
                  <Progress value={analytics.monthlyGrowth} className="h-2" />
                  
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Pending Referrals</span>
                    <span className="text-yellow-400 font-bold">{analytics.pendingReferrals}</span>
                  </div>
                  <Progress value={Math.min((analytics.pendingReferrals / analytics.totalReferrals) * 100, 100)} className="h-2" />
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Users Tab */}
        <TabsContent value="users" className="space-y-6">
          {/* Filters and Search */}
          <Card className="bg-[#2C2C2C] border-cyber-green/30">
            <CardHeader>
              <CardTitle className="text-cyber-green font-mono">User Management</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1">
                  <Input
                    placeholder="Search users, emails, or referral codes..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="bg-[#1A1A1A] border-cyber-green/50 text-white font-mono focus:ring-cyber-green"
                  />
                </div>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="px-3 py-2 bg-[#1A1A1A] border border-cyber-green/50 text-white rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-cyber-green"
                >
                  <option value="all">All Users</option>
                  <option value="active">Active Referrers</option>
                  <option value="inactive">Inactive Users</option>
                </select>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="px-3 py-2 bg-[#1A1A1A] border border-cyber-green/50 text-white rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-cyber-green"
                >
                  <option value="referrals">Sort by Referrals</option>
                  <option value="cubes">Sort by Cubes</option>
                  <option value="name">Sort by Name</option>
                  <option value="date">Sort by Date</option>
                </select>
                <Button
                  onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                  className="bg-cyber-green hover:bg-cyber-green/80 text-black font-mono"
                >
                  {sortOrder === 'asc' ? '↑' : '↓'}
                </Button>
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={() => exportData('csv')}
                  disabled={exportLoading}
                  className="bg-cyber-green hover:bg-cyber-green/80 text-black font-mono"
                >
                  <FaDownload className="mr-2" />
                  Export CSV
                </Button>
                <Button
                  onClick={() => exportData('json')}
                  disabled={exportLoading}
                  className="bg-cyber-green hover:bg-cyber-green/80 text-black font-mono"
                >
                  <FaDownload className="mr-2" />
                  Export JSON
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Users Table */}
          <Card className="bg-[#2C2C2C] border-cyber-green/30">
            <CardContent className="p-0">
              <div className="overflow-x-auto rounded-lg">
                <div className="min-w-[800px]">
                  <table className="w-full font-mono text-white">
                  <thead>
                    <tr className="bg-[#181f2a] text-cyber-green">
                      <th className="px-4 py-3 text-left">User</th>
                      <th className="px-4 py-3 text-left">Referral Code</th>
                      <th className="px-4 py-3 text-center">Referrals</th>
                      <th className="px-4 py-3 text-center">Cubes Earned</th>
                      <th className="px-4 py-3 text-center">Tier</th>
                      <th className="px-4 py-3 text-center">Status</th>
                      <th className="px-4 py-3 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((user) => {
                      const tier = getTierBadge(user.referralStats?.totalReferrals || 0);
                      return (
                        <tr key={user._id} className="border-b border-[#2a3441] hover:bg-[#2a3441] transition-colors">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-cyber-green/20 flex items-center justify-center text-cyber-green font-bold">
                                {(user.name || user.username || '?')[0].toUpperCase()}
                              </div>
                              <div>
                                <div className="font-bold">{user.name || user.username}</div>
                                <div className="text-xs text-gray-400">{user.email}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <code className="bg-[#1A1A1A] px-2 py-1 rounded-lg text-cyber-green font-mono">
                              {user.referralCode}
                            </code>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <div className="text-cyber-green font-bold">{user.referralStats?.totalReferrals || 0}</div>
                            <div className="text-xs text-gray-400">
                              {user.referralStats?.referrals?.length || 0} users
                            </div>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <div className="text-cyan-400 font-bold flex items-center justify-center gap-1">
                              <FaCube /> {user.referralStats?.cubesEarned || 0}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <Badge className={tier.color}>
                              {tier.icon} {tier.name}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-center">
                            {user.referralStats?.totalReferrals > 0 ? (
                              <Badge className="bg-cyber-green/20 text-cyber-green border-cyber-green">Active</Badge>
                            ) : (
                              <Badge className="bg-gray-600/20 text-gray-400 border-gray-600">Inactive</Badge>
                            )}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <div className="flex gap-2 justify-center">
                              <Button
                                size="sm"
                                onClick={() => {
                                  setSelectedUser(user);
                                  setUserDetailsOpen(true);
                                }}
                                className="bg-cyber-green hover:bg-cyber-green/80 text-black font-mono"
                              >
                                <FaEye />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                </div>
              </div>
              {filteredUsers.length === 0 && (
                <div className="text-center py-8 text-gray-400">
                  No users found matching your criteria
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tiers Tab */}
        <TabsContent value="tiers" className="space-y-6">
          <Card className="bg-[#232b39] border-primary">
            <CardHeader>
              <CardTitle className="text-primary flex items-center justify-between">
                Referral Tiers
                <Button onClick={openAddTier} className="bg-green-600 hover:bg-green-500">Add Tier</Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {tiersLoading ? (
                <div className="text-gray-400">Loading...</div>
              ) : (
                <div className="overflow-x-auto">
                  <div className="min-w-[600px]">
                    <table className="w-full font-mono text-white">
                    <thead>
                      <tr className="bg-[#181f2a] text-green-400">
                        <th className="px-4 py-3 text-left">Name</th>
                        <th className="px-4 py-3 text-center">Referrals Required</th>
                        <th className="px-4 py-3 text-center">Cubes Reward</th>
                        <th className="px-4 py-3 text-center">Order</th>
                        <th className="px-4 py-3 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tiers.map((tier: any) => (
                        <tr key={tier._id} className="hover:bg-[#181f2a] border-b border-gray-700">
                          <td className="px-4 py-3">{tier.name}</td>
                          <td className="px-4 py-3 text-center">{tier.referralsRequired}</td>
                          <td className="px-4 py-3 text-center">{tier.cubesReward}</td>
                          <td className="px-4 py-3 text-center">{tier.order}</td>
                          <td className="px-4 py-3 text-center">
                            <Button size="sm" onClick={() => openEditTier(tier)} className="bg-blue-600 hover:bg-blue-500 mr-2"><FaEdit /></Button>
                            <Button size="sm" onClick={() => handleDeleteTier(tier)} className="bg-red-600 hover:bg-red-500"><FaTrash /></Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
          <Dialog open={tierDialogOpen} onOpenChange={setTierDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editingTier ? 'Edit Referral Tier' : 'Add Referral Tier'}</DialogTitle>
                <DialogDescription>
                  Please fill out all fields. Referrals required, cubes reward, and order must be numbers.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleTierSubmit} className="space-y-4">
                <input
                  name="name"
                  value={tierForm.name}
                  onChange={handleTierFormChange}
                  placeholder="Tier Name"
                  required
                  className="w-full px-3 py-2 rounded bg-black border border-green-400 text-white font-mono"
                />
                <input
                  name="referralsRequired"
                  value={tierForm.referralsRequired}
                  onChange={handleTierFormChange}
                  placeholder="Referrals Required"
                  type="number"
                  min="1"
                  required
                  className="w-full px-3 py-2 rounded bg-black border border-green-400 text-white font-mono"
                />
                <input
                  name="cubesReward"
                  value={tierForm.cubesReward}
                  onChange={handleTierFormChange}
                  placeholder="Cubes Reward"
                  type="number"
                  min="1"
                  required
                  className="w-full px-3 py-2 rounded bg-black border border-green-400 text-white font-mono"
                />
                <input
                  name="order"
                  value={tierForm.order}
                  onChange={handleTierFormChange}
                  placeholder="Order"
                  type="number"
                  min="0"
                  required
                  className="w-full px-3 py-2 rounded bg-black border border-green-400 text-white font-mono"
                />
                {tierFormError && <div className="text-red-400 font-mono mb-2">{tierFormError}</div>}
                <div className="flex gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setTierDialogOpen(false)} className="border-gray-600 text-gray-300 hover:bg-gray-700">Cancel</Button>
                  <Button type="submit" className="bg-green-500 hover:bg-green-600 text-black font-mono">{editingTier ? 'Update Tier' : 'Add Tier'}</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="bg-[#232b39] border-purple-400">
              <CardHeader>
                <CardTitle className="text-purple-400">Referral Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Gold Tier (25+ referrals)</span>
                    <span className="text-yellow-400 font-bold">
                      {users.filter(u => (u.referralStats?.totalReferrals || 0) >= 25).length}
                    </span>
                  </div>
                  <Progress 
                    value={(users.filter(u => (u.referralStats?.totalReferrals || 0) >= 25).length / users.length) * 100} 
                    className="h-2" 
                  />
                  
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Silver Tier (10-24 referrals)</span>
                    <span className="text-gray-400 font-bold">
                      {users.filter(u => (u.referralStats?.totalReferrals || 0) >= 10 && (u.referralStats?.totalReferrals || 0) < 25).length}
                    </span>
                  </div>
                  <Progress 
                    value={(users.filter(u => (u.referralStats?.totalReferrals || 0) >= 10 && (u.referralStats?.totalReferrals || 0) < 25).length / users.length) * 100} 
                    className="h-2" 
                  />
                  
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Bronze Tier (5-9 referrals)</span>
                    <span className="text-orange-400 font-bold">
                      {users.filter(u => (u.referralStats?.totalReferrals || 0) >= 5 && (u.referralStats?.totalReferrals || 0) < 10).length}
                    </span>
                  </div>
                  <Progress 
                    value={(users.filter(u => (u.referralStats?.totalReferrals || 0) >= 5 && (u.referralStats?.totalReferrals || 0) < 10).length / users.length) * 100} 
                    className="h-2" 
                  />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-[#2C2C2C] border-cyber-green/30">
              <CardHeader>
                <CardTitle className="text-cyber-green font-mono">Performance Metrics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="bg-[#1A1A1A] rounded-lg p-4">
                    <div className="text-2xl font-bold text-cyber-green">{analytics.topReferrer.name}</div>
                    <div className="text-sm text-gray-400 font-mono">Top Referrer</div>
                    <div className="text-lg text-cyan-400 mt-1 font-mono">
                      {analytics.topReferrer.referrals} referrals • {analytics.topReferrer.cubesEarned} cubes
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-[#1A1A1A] rounded-lg p-3 text-center">
                      <div className="text-lg font-bold text-yellow-400">{analytics.conversionRate}%</div>
                      <div className="text-xs text-gray-400 font-mono">Conversion Rate</div>
                    </div>
                    <div className="bg-[#1A1A1A] rounded-lg p-3 text-center">
                      <div className="text-lg font-bold text-purple-400">{analytics.avgReferralsPerUser}</div>
                      <div className="text-xs text-gray-400 font-mono">Avg Per User</div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Settings Tab */}
        <TabsContent value="settings" className="space-y-6">
          <Card className="bg-[#2C2C2C] border-cyber-green/30">
            <CardHeader>
              <CardTitle className="text-cyber-green font-mono">Referral System Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="text-sm text-gray-400 mb-2 block font-mono">Cubes for New User</label>
                  <Input
                    type="number"
                    name="cubesForNewUser"
                    value={referralConfig.cubesForNewUser}
                    onChange={handleConfigChange}
                    className="bg-[#1A1A1A] border-cyber-green/50 text-white font-mono focus:border-cyber-green"
                    disabled={configLoading}
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-400 mb-2 block font-mono">Cubes for Referrer</label>
                  <Input
                    type="number"
                    name="cubesForReferrer"
                    value={referralConfig.cubesForReferrer}
                    onChange={handleConfigChange}
                    className="bg-[#1A1A1A] border-cyber-green/50 text-white font-mono focus:border-cyber-green"
                    disabled={configLoading}
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-400 mb-2 block font-mono">Referral Reward (cubes)</label>
                  <Input
                    type="number"
                    defaultValue="20"
                    className="bg-[#1A1A1A] border-cyber-green/50 text-white font-mono focus:border-cyber-green"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-400 mb-2 block font-mono">Max Referrals Per User</label>
                  <Input
                    type="number"
                    defaultValue="100"
                    className="bg-[#1A1A1A] border-cyber-green/50 text-white font-mono focus:border-cyber-green"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-400 mb-2 block font-mono">Reward Expiry (days)</label>
                  <Input
                    type="number"
                    defaultValue="30"
                    className="bg-[#1A1A1A] border-cyber-green/50 text-white font-mono focus:border-cyber-green"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-400 mb-2 block font-mono">Minimum Referrals for Bonus</label>
                  <Input
                    type="number"
                    defaultValue="5"
                    className="bg-[#1A1A1A] border-cyber-green/50 text-white font-mono focus:border-cyber-green"
                  />
                </div>
              </div>

              <div className="flex gap-4">
                <Button className="bg-cyber-green hover:bg-cyber-green/80 text-black font-mono font-bold" onClick={saveReferralConfig} disabled={configLoading}>
                  Save Settings
                </Button>
                <Button variant="outline" className="border-gray-600 text-gray-400 hover:bg-gray-600/20 font-mono" disabled={configLoading}>
                  Reset to Defaults
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* User Details Modal */}
      <Dialog open={userDetailsOpen} onOpenChange={setUserDetailsOpen}>
        <DialogContent className="bg-[#2C2C2C] border border-cyber-green/30 rounded-xl p-6 max-w-2xl w-full">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-cyber-green mb-4">
              User Details: {selectedUser?.name || selectedUser?.username}
            </DialogTitle>
          </DialogHeader>
          {selectedUser && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-gray-400">Name</label>
                  <div className="text-white font-mono">{selectedUser.name || 'N/A'}</div>
                </div>
                <div>
                  <label className="text-sm text-gray-400">Username</label>
                  <div className="text-white font-mono">@{selectedUser.username}</div>
                </div>
                <div>
                  <label className="text-sm text-gray-400">Email</label>
                  <div className="text-white font-mono">{selectedUser.email}</div>
                </div>
                <div>
                  <label className="text-sm text-gray-400">Referral Code</label>
                  <div className="text-green-400 font-mono">{selectedUser.referralCode}</div>
                </div>
                <div>
                  <label className="text-sm text-gray-400">Total Referrals</label>
                  <div className="text-green-400 font-bold">{selectedUser.referralStats?.totalReferrals || 0}</div>
                </div>
                <div>
                  <label className="text-sm text-gray-400">Cubes Earned</label>
                  <div className="text-cyan-400 font-bold">{selectedUser.referralStats?.cubesEarned || 0}</div>
                </div>
              </div>
              
              <div>
                <label className="text-sm text-gray-400">Referred Users</label>
                <div className="text-white font-mono">
                  {selectedUser.referralStats?.referrals?.length > 0 
                    ? selectedUser.referralStats.referrals.join(', ')
                    : 'No referrals yet'
                  }
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminReferrals;