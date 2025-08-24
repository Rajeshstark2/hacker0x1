import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useForm } from 'react-hook-form';
import {
  PlusIcon as Plus,
  PencilIcon as Edit2,
  TrashIcon as Trash2,
  ArrowTrendingUpIcon as TrendingUp,
  CubeIcon as Package,
  CurrencyDollarIcon as DollarSign,
  BoltIcon as Zap,
  StarIcon as Crown
} from '@heroicons/react/24/outline';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Table } from '@/components/ui/table';
import { useMemo } from 'react';

const CubeIcon = ({ className = '', size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <g filter="url(#glow)">
      <path d="M12 2L21 7V17L12 22L3 17V7L12 2Z" stroke="#80FF00" strokeWidth="2" fill="#101c11"/>
      <path d="M12 22V12" stroke="#80FF00" strokeWidth="2"/>
      <path d="M21 7L12 12L3 7" stroke="#80FF00" strokeWidth="2"/>
    </g>
    <defs>
      <filter id="glow" x="-10" y="-10" width="44" height="44" filterUnits="userSpaceOnUse">
        <feDropShadow dx="0" dy="0" stdDeviation="2" floodColor="#80FF00"/>
      </filter>
    </defs>
  </svg>
);

interface PremiumStats {
  totalPackages: number;
  activePackages: number;
  popularPackages: number;
  totalCubes: number;
  totalValue: number;
}

interface PremiumPackage {
  _id: string;
  id: string;
  name: string;
  cubes: number;
  price: number;
  originalPrice?: number;
  popular: boolean;
  description: string;
  isActive: boolean;
  sortOrder: number;
}

export default function AdminPremium() {
  const [packages, setPackages] = useState<PremiumPackage[]>([]);
  const [stats, setStats] = useState<PremiumStats>({
    totalPackages: 0,
    activePackages: 0,
    popularPackages: 0,
    totalCubes: 0,
    totalValue: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPackage, setEditingPackage] = useState<PremiumPackage | null>(null);
  const { fetchWithAuth } = useAuth();
  const { register, handleSubmit, reset, watch, setValue } = useForm();

  // Payment analytics state
  const [payments, setPayments] = useState<any[]>([]);
  const [totalMoney, setTotalMoney] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [todayMoney, setTodayMoney] = useState(0);
  const [todayCount, setTodayCount] = useState(0);

  const fetchPackages = async () => {
    try {
      setLoading(true);
      const [packagesRes, statsRes] = await Promise.all([
        fetchWithAuth('/api/admin/premium-packages'),
        fetchWithAuth('/api/admin/premium-stats')
      ]);
      
      const packagesData: PremiumPackage[] = await packagesRes.json();
      const statsData: PremiumStats = await statsRes.json();
      
      setPackages(packagesData);
      setStats(statsData);
    } catch (err) {
      setError('Failed to load premium packages');
    } finally {
      setLoading(false);
    }
  };

  // Fetch payments analytics
  const fetchPayments = async () => {
    try {
      const res = await fetchWithAuth('/api/admin/cube-payments');
      const data = await res.json();
      setPayments(data.payments || []);
      setTotalMoney(data.totalMoney || 0);
      setTotalCount(data.totalCount || 0);
      setTodayMoney(data.todayMoney || 0);
      setTodayCount(data.todayCount || 0);
    } catch (err) {
      setError('Failed to load payment analytics');
    }
  };

  useEffect(() => {
    fetchPackages();
    fetchPayments();
  }, []);

  const openModal = (pkg: PremiumPackage | null = null) => {
    setEditingPackage(pkg);
    if (pkg) {
      reset(pkg);
    } else {
      reset({
        id: '',
        name: '',
        cubes: 0,
        price: 0,
        originalPrice: 0,
        popular: false,
        description: '',
        isActive: true,
        sortOrder: 0
      });
    }
    setModalOpen(true);
  };

  const onSubmit = async (data: any) => {
    // Frontend validation
    if (!data.id || !data.name || !data.cubes || !data.price || !data.description) {
      setError('All fields are required.');
      return;
    }
    if (isNaN(Number(data.cubes)) || Number(data.cubes) < 1) {
      setError('Cubes must be a positive number.');
      return;
    }
    if (isNaN(Number(data.price)) || Number(data.price) < 0) {
      setError('Price must be a non-negative number.');
      return;
    }

    try {
      const url = editingPackage 
        ? `/api/admin/premium-packages/${editingPackage._id}`
        : '/api/admin/premium-packages';
      
      const method = editingPackage ? 'PUT' : 'POST';
      
      await fetchWithAuth(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      
      setModalOpen(false);
      fetchPackages();
    } catch (err) {
      setError('Failed to save package');
    }
  };

  const deletePackage = async (packageId: string) => {
    if (!confirm('Are you sure you want to delete this package?')) return;
    
    try {
      await fetchWithAuth(`/api/admin/premium-packages/${packageId}`, {
        method: 'DELETE'
      });
      fetchPackages();
    } catch (err) {
      setError('Failed to delete package');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen p-6 flex items-center justify-center">
        <div className="text-cyber-green font-mono">Loading premium packages...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6">
      <div className="flex items-center gap-3 mb-8">
        <Crown className="w-8 h-8 text-cyber-green" />
        <h2 className="text-3xl font-bold section-header">👑 Premium Package Management</h2>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <Card className="bg-[#2C2C2C] border-cyber-green/30">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <Package className="w-8 h-8 text-cyber-green" />
              <div>
                <div className="text-2xl font-bold text-cyber-green">{stats.totalPackages || 0}</div>
                <div className="text-xs text-gray-400">Total Packages</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[#2C2C2C] border-cyber-green/30">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <TrendingUp className="w-8 h-8 text-cyan-400" />
              <div>
                <div className="text-2xl font-bold text-cyan-400">{stats.activePackages || 0}</div>
                <div className="text-xs text-gray-400">Active Packages</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[#2C2C2C] border-cyber-green/30">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <Crown className="w-8 h-8 text-yellow-400" />
              <div>
                <div className="text-2xl font-bold text-yellow-400">{stats.popularPackages || 0}</div>
                <div className="text-xs text-gray-400">Popular Packages</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[#2C2C2C] border-cyber-green/30">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <DollarSign className="w-8 h-8 text-purple-400" />
              <div>
                <div className="text-2xl font-bold text-purple-400">₹{stats.totalValue || 0}</div>
                <div className="text-xs text-gray-400">Total Value</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Add Package Button */}
      <div className="mb-6">
        <Button
          onClick={() => openModal()}
          className="bg-cyber-green hover:bg-cyber-green/80 text-black font-mono"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add New Package
        </Button>
      </div>

      {/* Packages Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {packages.map((pkg: PremiumPackage) => (
          <Card key={pkg._id} className={`bg-[#2C2C2C] border transition-all duration-300 ${
            pkg.popular ? 'border-yellow-400/50 bg-yellow-400/5' : 'border-cyber-green/30 hover:border-cyber-green/60'
          }`}>
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg text-white font-mono">{pkg.name}</CardTitle>
                <div className="flex items-center gap-2">
                  {pkg.popular && (
                    <span className="bg-yellow-500 text-black px-2 py-1 rounded text-xs font-mono">
                      Popular
                    </span>
                  )}
                  <Switch
                    checked={pkg.isActive}
                    onCheckedChange={async (checked) => {
                      try {
                        await fetchWithAuth(`/api/admin/premium-packages/${pkg._id}`, {
                          method: 'PUT',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ isActive: checked })
                        });
                        fetchPackages();
                      } catch (err) {
                        setError('Failed to update package status');
                      }
                    }}
                  />
                </div>
              </div>
            </CardHeader>
            
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CubeIcon size={20} />
                  <span className="text-green-400 font-bold">{pkg.cubes} Cubes</span>
                </div>
                <div className="text-right">
                  <div className="text-xl font-bold text-white">₹{pkg.price}</div>
                  {pkg.originalPrice && (
                    <div className="text-sm text-gray-400 line-through">₹{pkg.originalPrice}</div>
                  )}
                </div>
              </div>
              
              <p className="text-sm text-gray-300">{pkg.description}</p>
              
              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-gray-400">Order: {pkg.sortOrder}</span>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openModal(pkg)}
                    className="text-cyan-400 border-cyan-400 hover:bg-cyan-400 hover:text-black"
                  >
                    <Edit2 className="w-3 h-3" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => deletePackage(pkg._id)}
                    className="text-red-400 border-red-400 hover:bg-red-400 hover:text-black"
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {packages.length === 0 && !loading && (
        <div className="text-center py-12">
          <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl text-gray-400 mb-2 font-identity-secondary">No Premium Packages</h3>
          <p className="text-gray-500 mb-4">Create your first premium package to get started</p>
          <Button onClick={() => openModal()} className="bg-green-500 hover:bg-green-600 text-black">
            <Plus className="w-4 h-4 mr-2" />
            Add Package
          </Button>
        </div>
      )}

      {/* Payments Analytics Section */}
      <div className="mt-12 mb-8">
        <h3 className="text-2xl font-bold section-header mb-4 flex items-center gap-2">
          <DollarSign className="w-6 h-6 text-cyber-green" /> User Payments & Analytics
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card className="bg-[#2C2C2C] border-cyber-green/30">
            <CardContent className="p-4">
              <div className="text-lg text-cyber-green font-mono">Total Revenue</div>
              <div className="text-2xl font-bold text-cyber-green">₹{totalMoney}</div>
              <div className="text-xs text-gray-400">{totalCount} payments</div>
            </CardContent>
          </Card>
          <Card className="bg-[#2C2C2C] border-cyber-green/30">
            <CardContent className="p-4">
              <div className="text-lg text-cyan-400 font-mono">Today's Revenue</div>
              <div className="text-2xl font-bold text-cyan-400">₹{todayMoney}</div>
              <div className="text-xs text-gray-400">{todayCount} payments</div>
            </CardContent>
          </Card>
        </div>
        <div className="overflow-x-auto rounded-lg shadow border border-cyber-green/30">
          <div className="min-w-[700px]">
            <table className="w-full divide-y divide-cyber-green/20 bg-[#2C2C2C]">
            <thead>
              <tr className="bg-[#181f2a]">
                <th className="px-4 py-3 text-left text-xs font-mono text-cyber-green">User</th>
                <th className="px-4 py-3 text-left text-xs font-mono text-cyber-green">Email</th>
                <th className="px-4 py-3 text-left text-xs font-mono text-cyber-green">Amount (₹)</th>
                <th className="px-4 py-3 text-left text-xs font-mono text-cyber-green">Cubes</th>
                <th className="px-4 py-3 text-left text-xs font-mono text-cyber-green">Package</th>
                <th className="px-4 py-3 text-left text-xs font-mono text-cyber-green">Date</th>
              </tr>
            </thead>
            <tbody>
              {payments.length === 0 ? (
                <tr><td colSpan={6} className="text-center text-gray-400 py-6 font-mono">No payments found.</td></tr>
              ) : (
                payments.map((p, i) => (
                  <tr key={p._id || i} className="border-b border-[#2a3441] hover:bg-[#2a3441] transition-colors">
                    <td className="px-4 py-3 text-cyber-green font-mono font-medium">{p.user?.name || 'User'}</td>
                    <td className="px-4 py-3 text-gray-300 font-mono">{p.user?.email || ''}</td>
                    <td className="px-4 py-3 text-cyber-green font-bold font-mono">₹{p.amount}</td>
                    <td className="px-4 py-3 text-cyber-green font-mono flex items-center gap-1"><CubeIcon size={16} />{p.amount}</td>
                    <td className="px-4 py-3 text-gray-300 font-mono">{p.metadata?.packageName || ''}</td>
                    <td className="px-4 py-3 text-gray-400 font-mono">{new Date(p.createdAt).toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          </div>
        </div>
      </div>

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 p-4">
          <Card className="bg-[#232b39] border-green-400 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <CardHeader>
              <CardTitle className="text-green-400 font-mono">
                {editingPackage ? 'Edit Package' : 'Create New Package'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="id" className="text-green-400">Package ID</Label>
                    <Input
                      id="id"
                      {...register('id', { required: true })}
                      placeholder="e.g., starter, hacker, elite"
                      className="bg-black border-green-400 text-white"
                      disabled={!!editingPackage}
                    />
                  </div>
                  <div>
                    <Label htmlFor="name" className="text-green-400">Package Name</Label>
                    <Input
                      id="name"
                      {...register('name', { required: true })}
                      placeholder="e.g., Starter Pack"
                      className="bg-black border-green-400 text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="cubes" className="text-green-400">Cubes</Label>
                    <Input
                      id="cubes"
                      type="number"
                      min="1"
                      {...register('cubes', { required: true, min: 1 })}
                      className="bg-black border-green-400 text-white"
                    />
                  </div>
                  <div>
                    <Label htmlFor="price" className="text-green-400">Price (₹)</Label>
                    <Input
                      id="price"
                      type="number"
                      min="0"
                      step="0.01"
                      {...register('price', { required: true, min: 0 })}
                      className="bg-black border-green-400 text-white"
                    />
                  </div>
                  <div>
                    <Label htmlFor="originalPrice" className="text-green-400">Original Price (₹)</Label>
                    <Input
                      id="originalPrice"
                      type="number"
                      min="0"
                      step="0.01"
                      {...register('originalPrice', { min: 0 })}
                      className="bg-black border-green-400 text-white"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="description" className="text-green-400">Description</Label>
                  <Textarea
                    id="description"
                    {...register('description', { required: true })}
                    placeholder="Describe what this package offers..."
                    className="bg-black border-green-400 text-white"
                    rows={3}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="sortOrder" className="text-green-400">Sort Order</Label>
                    <Input
                      id="sortOrder"
                      type="number"
                      {...register('sortOrder', { valueAsNumber: true })}
                      className="bg-black border-green-400 text-white"
                    />
                  </div>
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="popular"
                      {...register('popular')}
                      onCheckedChange={(checked) => setValue('popular', checked)}
                    />
                    <Label htmlFor="popular" className="text-green-400">Popular Package</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="isActive"
                      {...register('isActive')}
                      onCheckedChange={(checked) => setValue('isActive', checked)}
                      defaultChecked={true}
                    />
                    <Label htmlFor="isActive" className="text-green-400">Active</Label>
                  </div>
                </div>

                <div className="flex gap-2 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setModalOpen(false)}
                    className="border-gray-600 text-gray-300 hover:bg-gray-700"
                  >
                    Cancel
                  </Button>
                  <Button type="submit" className="bg-green-500 hover:bg-green-600 text-black font-mono">
                    {editingPackage ? 'Update Package' : 'Create Package'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {error && (
        <div className="fixed bottom-4 right-4 bg-red-500 text-white px-4 py-2 rounded font-mono">
          {error}
        </div>
      )}
    </div>
  );
} 