import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Gem, Zap } from 'lucide-react';

interface User {
  _id: string;
  name: string;
  email: string;
}

interface Gift {
  _id?: string;
  name: string;
  description: string;
  cubes: number;
  xp: number;
  active: boolean;
  message?: string;
  recipients?: string[];
  claimedCount?: number;
  pendingCount?: number;
  claimedUsers?: User[];
  pendingUsers?: User[];
}

const CubeIcon = ({ className = "", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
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

const AdminGifts = () => {
  const [gifts, setGifts] = useState<Gift[]>([]);
  const [form, setForm] = useState<Gift>({ name: '', description: '', cubes: 0, xp: 0, active: true, recipients: [] });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [allUsers, setAllUsers] = useState(true);
  const [expandedGift, setExpandedGift] = useState<string | null>(null);
  const [userSearch, setUserSearch] = useState('');
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);

  const fetchGifts = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/gifts?analytics=1', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await res.json();
      if (Array.isArray(data)) {
        setGifts(data);
      } else {
        setError(data?.message || 'Failed to fetch gifts.');
        setGifts([]);
      }
    } catch (err) {
      setError('Failed to fetch gifts.');
      setGifts([]);
    }
    setLoading(false);
  };

  const fetchUsers = async () => {
    const res = await fetch('/api/admin/users', {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    });
    const data = await res.json();
    setUsers(data);
  };

  useEffect(() => { fetchGifts(); fetchUsers(); }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox' && e.target instanceof HTMLInputElement) {
      setForm(f => ({ ...f, [name]: (e.target as HTMLInputElement).checked }));
    } else if (name === 'recipients') {
      const selected = Array.from((e.target as HTMLSelectElement).selectedOptions).map(opt => opt.value);
      setForm(f => ({ ...f, recipients: selected }));
    } else {
      setForm(f => ({
        ...f,
        [name]: type === 'number' ? Number(value) : value
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const headers = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` };
    const payload = { ...form };
    if (allUsers) {
      delete payload.recipients;
    } else {
      payload.recipients = selectedUsers;
    }
    if (editingId) {
      await fetch(`/api/admin/gifts/${editingId}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify(payload)
      });
    } else {
      await fetch('/api/admin/gifts', {
        method: 'POST',
        headers,
        body: JSON.stringify(payload)
      });
    }
    setForm({ name: '', description: '', cubes: 0, xp: 0, active: true, recipients: [] });
    setAllUsers(true);
    setEditingId(null);
    setLoading(false);
    fetchGifts();
  };

  const handleEdit = (gift: Gift) => {
    setForm({ ...gift, recipients: gift.recipients || [] });
    setAllUsers(!gift.recipients || gift.recipients.length === 0);
    setEditingId(gift._id!);
    setSelectedUsers(gift.recipients || []);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this gift?')) return;
    await fetch(`/api/admin/gifts/${id}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } });
    fetchGifts();
  };

  const filteredUsers = users.filter(u =>
    u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
    u.email.toLowerCase().includes(userSearch.toLowerCase())
  );

  const handleUserCheck = (userId: string) => {
    setSelectedUsers(prev =>
      prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
    );
  };

  const handleSelectAll = () => setSelectedUsers(filteredUsers.map(u => u._id));
  const handleDeselectAll = () => setSelectedUsers([]);

  if (error) {
    return <div className="text-red-500 p-8 text-center">Failed to load gifts. {error}</div>;
  }

  return (
    <div className="container mx-auto py-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className="md:col-span-2 bg-[#2C2C2C] border-cyber-green/30">
          <CardHeader>
            <CardTitle className="text-cyber-green font-mono">{editingId ? 'Edit Gift' : 'Create Gift'}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block mb-2 text-cyber-green font-mono">Gift Name</label>
                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Gift Name"
                    required
                    className="w-full bg-[#1A1A1A] border border-cyber-green/50 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-cyber-green font-mono"
                  />
                </div>
                <div className="relative">
                  <label className="block mb-2 text-cyber-green font-mono">Cubes</label>
                  <CubeIcon className="absolute left-3 top-1/2 -translate-y-1/2" size={20} />
                  <input
                    name="cubes"
                    type="number"
                    min={0}
                    value={form.cubes}
                    onChange={handleChange}
                    placeholder="0"
                    className="w-full pl-10 bg-[#1A1A1A] border border-cyber-green/50 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-cyber-green font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div className="relative">
                  <label className="block mb-2 text-yellow-400 font-mono">XP</label>
                  <Zap className="absolute left-3 top-1/2 -translate-y-1/2 text-yellow-400 w-5 h-5" />
                  <input
                    name="xp"
                    type="number"
                    min={0}
                    value={form.xp}
                    onChange={handleChange}
                    placeholder="0"
                    className="w-full pl-10 bg-[#1A1A1A] border border-yellow-400/50 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-yellow-400 font-mono"
                  />
                </div>
                <div className="flex items-center gap-4 mt-6">
                  <div
                    className={`w-10 h-10 flex items-center justify-center rounded-lg ${form.active ? "bg-cyber-green" : "bg-gray-700"} cursor-pointer transition-colors`}
                    onClick={() => setForm(f => ({ ...f, active: !f.active }))}
                    tabIndex={0}
                    role="checkbox"
                    aria-checked={form.active}
                  >
                    {form.active && <svg className="text-black w-7 h-7" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path d="M5 13l4 4L19 7" /></svg>}
                  </div>
                  <span className="text-cyber-green text-lg font-mono">Active</span>
                </div>
              </div>
              <Input name="message" value={form.message || ''} onChange={handleChange} placeholder="Gift message (optional)" className="col-span-1 md:col-span-2" />
              <Textarea name="description" value={form.description} onChange={handleChange} placeholder="Description" required className="col-span-1 md:col-span-2" />
              <div className="col-span-1 md:col-span-2 flex flex-col gap-2">
                <div className="flex gap-4 items-center mb-2">
                  <label className="flex items-center gap-2">
                    <Input type="radio" checked={allUsers} onChange={() => { setAllUsers(true); setSelectedUsers([]); setForm(f => ({ ...f, recipients: [] })); }} /> All Users
                  </label>
                  <label className="flex items-center gap-2">
                    <Input type="radio" checked={!allUsers} onChange={() => setAllUsers(false)} /> Selected Users
                  </label>
                </div>
                {!allUsers && (
                  <div className="border rounded p-2 bg-background">
                    <Input
                      placeholder="Search users by name or email..."
                      value={userSearch}
                      onChange={e => setUserSearch(e.target.value)}
                      className="mb-2"
                    />
                    <div className="flex gap-2 mb-2">
                      <Button type="button" size="sm" onClick={handleSelectAll}>Select All</Button>
                      <Button type="button" size="sm" onClick={handleDeselectAll}>Deselect All</Button>
                    </div>
                    <div className="max-h-40 overflow-y-auto space-y-1">
                      {filteredUsers.map(u => (
                        <label key={u._id} className="flex items-center gap-2">
                          <Checkbox checked={selectedUsers.includes(u._id)} onCheckedChange={() => handleUserCheck(u._id)} />
                          <span>{u.name} <span className="text-xs text-muted-foreground">({u.email})</span></span>
                        </label>
                      ))}
                      {filteredUsers.length === 0 && <div className="text-muted-foreground text-sm">No users found.</div>}
                    </div>
                  </div>
                )}
              </div>
              <Button type="submit" className="col-span-1 md:col-span-2 bg-cyber-green text-black hover:bg-cyber-green/80 font-mono" disabled={loading}>{editingId ? 'Update' : 'Create'} Gift</Button>
            </form>
          </CardContent>
        </Card>
        <Card className="bg-[#2C2C2C] border-cyber-green/30">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <Gem className="w-8 h-8 text-cyber-green" />
              <div>
                <div className="text-2xl font-bold text-cyber-green">{gifts.length}</div>
                <div className="text-xs text-gray-400 font-mono">Total Gifts</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      <Card className="bg-[#2C2C2C] border-cyber-green/30">
        <CardHeader>
          <CardTitle className="text-cyber-green font-mono">All Gifts</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <div className="min-w-[800px]">
              <table className="w-full font-mono text-white">
              <thead>
                <tr className="bg-[#181f2a] text-cyber-green">
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-left">Description</th>
                  <th className="px-4 py-3 text-center">Cubes</th>
                  <th className="px-4 py-3 text-center">XP</th>
                  <th className="px-4 py-3 text-center">Active</th>
                  <th className="px-4 py-3 text-left">Message</th>
                  <th className="px-4 py-3 text-center">Recipients</th>
                  <th className="px-4 py-3 text-center">Claimed</th>
                  <th className="px-4 py-3 text-center">Pending</th>
                  <th className="px-4 py-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {gifts.map(gift => (
                  <tr key={gift._id} className="border-b border-[#2a3441] hover:bg-[#2a3441] transition-colors">
                    <td className="px-4 py-3 font-medium text-cyber-green">{gift.name}</td>
                    <td className="px-4 py-3 max-w-xs truncate" title={gift.description}>{gift.description}</td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-flex items-center gap-1 bg-cyber-green/20 text-cyber-green px-2 py-1 rounded-lg font-mono">
                        <Gem className="w-3 h-3" />
                        {gift.cubes}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-flex items-center gap-1 bg-yellow-500/20 text-yellow-400 px-2 py-1 rounded-lg font-mono">
                        <Zap className="w-3 h-3" />
                        {gift.xp}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {gift.active ? (
                        <span className="bg-cyber-green/20 text-cyber-green px-2 py-1 rounded-lg font-mono">Active</span>
                      ) : (
                        <span className="bg-red-500/20 text-red-400 px-2 py-1 rounded-lg font-mono">Inactive</span>
                      )}
                    </td>
                    <td className="px-4 py-3 max-w-xs truncate" title={gift.message}>{gift.message || '-'}</td>
                    <td className="px-4 py-3 text-center">
                      {!gift.recipients || gift.recipients.length === 0 ? (
                        <span className="bg-cyber-green/20 text-cyber-green px-2 py-1 rounded-lg font-mono">All Users</span>
                      ) : (
                        <span className="bg-blue-500/20 text-blue-400 px-2 py-1 rounded-lg font-mono">Selected ({gift.recipients.length})</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <span className="bg-cyber-green/20 text-cyber-green px-2 py-1 rounded-lg font-mono">{gift.claimedCount || 0}</span>
                        {gift.claimedUsers && gift.claimedUsers.length > 0 && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-cyber-green text-cyber-green hover:bg-cyber-green/10 font-mono"
                            onClick={() => setExpandedGift(expandedGift === gift._id + '-claimed' ? null : gift._id! + '-claimed')}
                          >
                            {expandedGift === gift._id + '-claimed' ? 'Hide' : 'Show'}
                          </Button>
                        )}
                      </div>
                      {expandedGift === gift._id + '-claimed' && gift.claimedUsers && (
                        <div className="mt-2 max-h-32 overflow-y-auto bg-[#181f2a] border border-cyber-green/30 rounded-lg p-2 shadow">
                          <div className="font-bold mb-1 text-cyber-green font-mono">Claimed Users:</div>
                          <div className="space-y-1">
                            {gift.claimedUsers.map(u => (
                              <div key={u._id} className="text-sm text-gray-300">{u.name} <span className="text-gray-500">({u.email})</span></div>
                            ))}
                          </div>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <span className="bg-yellow-500/20 text-yellow-400 px-2 py-1 rounded-lg font-mono">{gift.pendingCount || 0}</span>
                        {gift.pendingUsers && gift.pendingUsers.length > 0 && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-yellow-400 text-yellow-400 hover:bg-yellow-400/10"
                            onClick={() => setExpandedGift(expandedGift === gift._id + '-pending' ? null : gift._id! + '-pending')}
                          >
                            {expandedGift === gift._id + '-pending' ? 'Hide' : 'Show'}
                          </Button>
                        )}
                      </div>
                      {expandedGift === gift._id + '-pending' && gift.pendingUsers && (
                        <div className="mt-2 max-h-32 overflow-y-auto bg-[#181f2a] border border-yellow-400/30 rounded-lg p-2 shadow">
                          <div className="font-bold mb-1 text-yellow-400 font-mono">Pending Users:</div>
                          <div className="space-y-1">
                            {gift.pendingUsers.map(u => (
                              <div key={u._id} className="text-sm text-gray-300">{u.name} <span className="text-gray-500">({u.email})</span></div>
                            ))}
                          </div>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleEdit(gift)}
                          className="bg-cyber-green text-black hover:bg-cyber-green/80 font-mono"
                        >
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDelete(gift._id!)}
                          className="bg-red-500/20 text-red-400 border-red-400 hover:bg-red-500/30 font-mono"
                        >
                          Delete
                        </Button>
                      </div>
                    </td>
                </tr>
              ))}
                ))}
              </tbody>
            </table>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminGifts; 