import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import {
  PlusIcon as Plus,
  PencilIcon as Edit,
  TrashIcon as Trash,
  EyeIcon as Eye,
  EyeSlashIcon as EyeOff,
  MegaphoneIcon as Megaphone,
  CalendarIcon as Calendar,
  UserIcon as User
} from '@heroicons/react/24/outline';
import { motion } from 'framer-motion';

interface Announcement {
  _id: string;
  title: string;
  content: string;
  type: 'info' | 'warning' | 'success' | 'error';
  isActive: boolean;
  priority: 'low' | 'medium' | 'high';
  targetAudience: 'all' | 'students' | 'admins';
  expiresAt?: string;
  createdAt: string;
  createdBy: string;
}

const AdminAnnouncements: React.FC = () => {
  const { fetchWithAuth } = useAuth();
  const { toast } = useToast();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState<Announcement | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  const [formData, setFormData] = useState({
    title: '',
    content: '',
    type: 'info' as 'info' | 'warning' | 'success' | 'error',
    priority: 'medium' as 'low' | 'medium' | 'high',
    targetAudience: 'all' as 'all' | 'students' | 'admins',
    expiresAt: '',
    isActive: true
  });

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const fetchAnnouncements = async () => {
    try {
      setLoading(true);
      // Mock data for announcements since there's no backend API
      const mockAnnouncements: Announcement[] = [
        {
          _id: '1',
          title: 'Welcome to Hacker0x1 Platform!',
          content: 'We are excited to have you join our cybersecurity learning platform. Start your journey with our beginner-friendly courses.',
          type: 'success',
          isActive: true,
          priority: 'high',
          targetAudience: 'all',
          createdAt: new Date().toISOString(),
          createdBy: 'Admin'
        },
        {
          _id: '2',
          title: 'New CTF Challenges Available',
          content: 'Check out our latest Capture The Flag challenges in the Games section. Test your skills and earn cubes!',
          type: 'info',
          isActive: true,
          priority: 'medium',
          targetAudience: 'students',
          createdAt: new Date(Date.now() - 86400000).toISOString(),
          createdBy: 'Admin'
        },
        {
          _id: '3',
          title: 'Scheduled Maintenance',
          content: 'The platform will undergo maintenance on Sunday from 2:00 AM to 4:00 AM UTC. Some features may be temporarily unavailable.',
          type: 'warning',
          isActive: false,
          priority: 'high',
          targetAudience: 'all',
          expiresAt: new Date(Date.now() + 604800000).toISOString(),
          createdAt: new Date(Date.now() - 172800000).toISOString(),
          createdBy: 'Admin'
        }
      ];

      setAnnouncements(mockAnnouncements);
    } catch (error) {
      console.error('Error fetching announcements:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch announcements',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Mock implementation - in a real app this would call the API
      const newAnnouncement: Announcement = {
        _id: editingAnnouncement?._id || Date.now().toString(),
        ...formData,
        createdAt: editingAnnouncement?.createdAt || new Date().toISOString(),
        createdBy: 'Admin'
      };

      if (editingAnnouncement) {
        // Update existing announcement
        setAnnouncements(prev =>
          prev.map(ann => ann._id === editingAnnouncement._id ? newAnnouncement : ann)
        );
      } else {
        // Add new announcement
        setAnnouncements(prev => [newAnnouncement, ...prev]);
      }

      toast({
        title: 'Success',
        description: `Announcement ${editingAnnouncement ? 'updated' : 'created'} successfully`
      });
      setModalOpen(false);
      setEditingAnnouncement(null);
      resetForm();
    } catch (error) {
      console.error('Error saving announcement:', error);
      toast({
        title: 'Error',
        description: 'Failed to save announcement',
        variant: 'destructive'
      });
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this announcement?')) return;

    try {
      // Mock implementation - remove from local state
      setAnnouncements(prev => prev.filter(ann => ann._id !== id));

      toast({
        title: 'Success',
        description: 'Announcement deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting announcement:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete announcement',
        variant: 'destructive'
      });
    }
  };

  const toggleActive = async (announcement: Announcement) => {
    try {
      // Mock implementation - update local state
      setAnnouncements(prev =>
        prev.map(ann =>
          ann._id === announcement._id
            ? { ...ann, isActive: !ann.isActive }
            : ann
        )
      );

      toast({
        title: 'Success',
        description: `Announcement ${!announcement.isActive ? 'activated' : 'deactivated'}`
      });
    } catch (error) {
      console.error('Error toggling announcement:', error);
    }
  };

  const openModal = (announcement: Announcement | null = null) => {
    setEditingAnnouncement(announcement);
    if (announcement) {
      setFormData({
        title: announcement.title,
        content: announcement.content,
        type: announcement.type,
        priority: announcement.priority,
        targetAudience: announcement.targetAudience,
        expiresAt: announcement.expiresAt ? announcement.expiresAt.split('T')[0] : '',
        isActive: announcement.isActive
      });
    } else {
      resetForm();
    }
    setModalOpen(true);
  };

  const resetForm = () => {
    setFormData({
      title: '',
      content: '',
      type: 'info',
      priority: 'medium',
      targetAudience: 'all',
      expiresAt: '',
      isActive: true
    });
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'success': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'warning': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'error': return 'bg-red-500/20 text-red-400 border-red-500/30';
      default: return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'medium': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      default: return 'bg-green-500/20 text-green-400 border-green-500/30';
    }
  };

  const filteredAnnouncements = announcements.filter(announcement => {
    const matchesSearch = announcement.title.toLowerCase().includes(search.toLowerCase()) ||
                         announcement.content.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === 'all' || 
                         (filter === 'active' && announcement.isActive) ||
                         (filter === 'inactive' && !announcement.isActive) ||
                         announcement.type === filter;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="min-h-screen pt-20 px-4 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl lg:text-4xl font-bold section-header mb-2">
              📣 Announcements Management
            </h1>
            <p className="text-gray-400 font-mono">
              Manage platform-wide announcements and notifications
            </p>
          </div>
          <Button
            onClick={() => openModal()}
            className="bg-cyber-green hover:bg-cyber-green/80 text-black font-bold px-6 py-3 font-mono"
          >
            <Plus className="w-5 h-5 mr-2" />
            Add Announcement
          </Button>
        </div>

        {/* Filters */}
        <Card className="bg-[#2C2C2C] border-cyber-green/30 mb-6">
          <CardContent className="p-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <Input
                  placeholder="Search announcements..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="bg-[#1A1A1A] border-cyber-green/50 text-white font-mono"
                />
              </div>
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="bg-[#1A1A1A] border border-cyber-green/50 rounded-lg px-3 py-2 text-cyber-green font-mono"
              >
                <option value="all">All Announcements</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="info">Info</option>
                <option value="warning">Warning</option>
                <option value="success">Success</option>
                <option value="error">Error</option>
              </select>
            </div>
          </CardContent>
        </Card>

        {/* Announcements List */}
        {loading ? (
          <div className="text-center py-8">
            <div className="text-cyber-green font-mono">Loading announcements...</div>
          </div>
        ) : (
          <div className="grid gap-6">
            {filteredAnnouncements.map((announcement) => (
              <motion.div
                key={announcement._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-[#2C2C2C] border border-cyber-green/30 rounded-xl p-6 hover:border-cyber-green/50 transition-all"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-xl font-bold text-white font-mono">{announcement.title}</h3>
                      <Badge className={getTypeColor(announcement.type)}>
                        {announcement.type}
                      </Badge>
                      <Badge className={getPriorityColor(announcement.priority)}>
                        {announcement.priority}
                      </Badge>
                      <Badge className="bg-cyber-green/20 text-cyber-green border-cyber-green/30">
                        {announcement.targetAudience}
                      </Badge>
                    </div>
                    <p className="text-gray-300 mb-3 font-mono text-sm">{announcement.content}</p>
                    <div className="flex items-center gap-4 text-xs text-gray-400 font-mono">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {new Date(announcement.createdAt).toLocaleDateString()}
                      </span>
                      {announcement.expiresAt && (
                        <span className="flex items-center gap-1">
                          Expires: {new Date(announcement.expiresAt).toLocaleDateString()}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <User className="w-4 h-4" />
                        {announcement.createdBy}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 ml-4">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => toggleActive(announcement)}
                      className={`${announcement.isActive
                        ? 'border-cyber-green/50 text-cyber-green hover:bg-cyber-green hover:text-black'
                        : 'border-gray-500 text-gray-400 hover:bg-gray-500 hover:text-white'
                      } font-mono`}
                    >
                      {announcement.isActive ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openModal(announcement)}
                      className="border-blue-500/50 text-blue-400 hover:bg-blue-500 hover:text-white font-mono"
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDelete(announcement._id)}
                      className="border-red-500/50 text-red-400 hover:bg-red-500 hover:text-white font-mono"
                    >
                      <Trash className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </motion.div>
            ))}
            {filteredAnnouncements.length === 0 && (
              <div className="text-center py-12">
                <Megaphone className="w-16 h-16 text-gray-500 mx-auto mb-4" />
                <p className="text-gray-400 font-mono">No announcements found</p>
              </div>
            )}
          </div>
        )}

        {/* Modal */}
        <Dialog open={modalOpen} onOpenChange={setModalOpen}>
          <DialogContent className="bg-[#2C2C2C] border border-cyber-green/30 max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-cyber-green font-mono">
                {editingAnnouncement ? 'Edit Announcement' : 'Create Announcement'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-cyber-green text-sm font-mono mb-2 block">Title</label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  className="bg-[#1A1A1A] border-cyber-green/50 text-white font-mono"
                  required
                />
              </div>
              <div>
                <label className="text-cyber-green text-sm font-mono mb-2 block">Content</label>
                <textarea
                  value={formData.content}
                  onChange={(e) => setFormData({...formData, content: e.target.value})}
                  className="w-full px-4 py-2 bg-[#1A1A1A] border border-cyber-green/50 rounded text-white font-mono focus:outline-none focus:ring-2 focus:ring-cyber-green"
                  rows={4}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-cyber-green text-sm font-mono mb-2 block">Type</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({...formData, type: e.target.value as any})}
                    className="w-full px-4 py-2 bg-[#1A1A1A] border border-cyber-green/50 rounded text-white font-mono"
                  >
                    <option value="info">Info</option>
                    <option value="warning">Warning</option>
                    <option value="success">Success</option>
                    <option value="error">Error</option>
                  </select>
                </div>
                <div>
                  <label className="text-cyber-green text-sm font-mono mb-2 block">Priority</label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({...formData, priority: e.target.value as any})}
                    className="w-full px-4 py-2 bg-[#1A1A1A] border border-cyber-green/50 rounded text-white font-mono"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-cyber-green text-sm font-mono mb-2 block">Target Audience</label>
                  <select
                    value={formData.targetAudience}
                    onChange={(e) => setFormData({...formData, targetAudience: e.target.value as any})}
                    className="w-full px-4 py-2 bg-[#1A1A1A] border border-cyber-green/50 rounded text-white font-mono"
                  >
                    <option value="all">All Users</option>
                    <option value="students">Students Only</option>
                    <option value="admins">Admins Only</option>
                  </select>
                </div>
                <div>
                  <label className="text-cyber-green text-sm font-mono mb-2 block">Expires At (Optional)</label>
                  <Input
                    type="date"
                    value={formData.expiresAt}
                    onChange={(e) => setFormData({...formData, expiresAt: e.target.value})}
                    className="bg-[#1A1A1A] border-cyber-green/50 text-white font-mono"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({...formData, isActive: e.target.checked})}
                  className="w-4 h-4 text-cyber-green bg-[#1A1A1A] border-cyber-green/50 rounded"
                />
                <label htmlFor="isActive" className="text-cyber-green text-sm font-mono">
                  Active (visible to users)
                </label>
              </div>
              <div className="flex gap-4 pt-4">
                <Button
                  type="submit"
                  className="flex-1 bg-cyber-green hover:bg-cyber-green/80 text-black font-bold font-mono"
                >
                  {editingAnnouncement ? 'Update' : 'Create'} Announcement
                </Button>
                <Button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  variant="outline"
                  className="border-gray-500 text-gray-400 hover:bg-gray-500 hover:text-white font-mono"
                >
                  Cancel
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default AdminAnnouncements;
