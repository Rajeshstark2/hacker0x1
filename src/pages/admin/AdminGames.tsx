import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  PlusIcon as Plus,
  PencilIcon as Edit,
  TrashIcon as Trash2,
  EyeIcon as Eye,
  MagnifyingGlassIcon as Search,
  FunnelIcon as Filter,
  TrophyIcon as Trophy,
  BoltIcon as Zap,
  ClockIcon as Clock,
  UsersIcon as Users,
  TagIcon as Tag,
  DocumentTextIcon as FileText,
  CheckIcon as Save,
  XMarkIcon as X,
  ExclamationTriangleIcon as AlertCircle,
  CheckCircleIcon as CheckCircle,
  PlayIcon as Play
} from '@heroicons/react/24/outline';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';

interface Game {
  _id: string;
  title: string;
  slug: string;
  description: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';
  category: string;
  rewardCubes: number;
  rewardXP: number;
  flag: string;
  hint?: string;
  timeLimit: number;
  isActive: boolean;
  tags: string[];
  htmlFile?: string;
  stats: {
    totalAttempts: number;
    totalCompletions: number;
    averageTime: number;
  };
  createdAt: string;
}

const AdminGames = () => {
  const { fetchWithAuth } = useAuth();
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingGame, setEditingGame] = useState<Game | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDifficulty, setFilterDifficulty] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    description: '',
    difficulty: 'Beginner' as 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert',
    category: 'Web Security',
    rewardCubes: 100,
    rewardXP: 500,
    flag: '',
    hint: '',
    timeLimit: 30,
    isActive: true,
    tags: [] as string[],
    htmlFile: ''
  });

  const categories = [
    'Web Security', 'Cryptography', 'Forensics', 'Reverse Engineering',
    'OSINT', 'Network Security', 'Malware Analysis', 'Binary Exploitation'
  ];

  const difficulties = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];

  useEffect(() => {
    fetchGames();
  }, []);

  const fetchGames = async () => {
    try {
      const response = await fetchWithAuth('/api/games/admin/all');
      if (!response.ok) {
        console.error('Failed to fetch games:', response.status, response.statusText);
        setGames([]);
        return;
      }
      const data = await response.json();
      setGames(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching games:', error);
      setGames([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const url = editingGame 
        ? `/api/games/admin/${editingGame._id}`
        : '/api/games/admin/create';
      
      const method = editingGame ? 'PUT' : 'POST';
      
      const response = await fetchWithAuth(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        setShowModal(false);
        setEditingGame(null);
        resetForm();
        fetchGames();
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to save game');
      }
    } catch (error) {
      console.error('Error saving game:', error);
      alert('Failed to save game');
    }
  };

  const handleDelete = async (gameId: string) => {
    if (!confirm('Are you sure you want to delete this game?')) return;
    
    try {
      const response = await fetchWithAuth(`/api/games/admin/${gameId}`, {
        method: 'DELETE'
      });

      if (response.ok) {
        fetchGames();
      } else {
        alert('Failed to delete game');
      }
    } catch (error) {
      console.error('Error deleting game:', error);
      alert('Failed to delete game');
    }
  };

  const handleEdit = (game: Game) => {
    setEditingGame(game);
    setFormData({
      title: game.title,
      slug: game.slug,
      description: game.description,
      difficulty: game.difficulty,
      category: game.category,
      rewardCubes: game.rewardCubes,
      rewardXP: game.rewardXP,
      flag: game.flag,
      hint: game.hint || '',
      timeLimit: game.timeLimit,
      isActive: game.isActive,
      tags: game.tags,
      htmlFile: game.htmlFile || ''
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      title: '',
      slug: '',
      description: '',
      difficulty: 'Beginner',
      category: 'Web Security',
      rewardCubes: 100,
      rewardXP: 500,
      flag: '',
      hint: '',
      timeLimit: 30,
      isActive: true,
      tags: [],
      htmlFile: ''
    });
  };

  const filteredGames = Array.isArray(games) ? games.filter(game => {
    const matchesSearch = game.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         game.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDifficulty = !filterDifficulty || game.difficulty === filterDifficulty;
    const matchesCategory = !filterCategory || game.category === filterCategory;
    const matchesStatus = !filterStatus || 
      (filterStatus === 'active' && game.isActive) ||
      (filterStatus === 'inactive' && !game.isActive);
    
    return matchesSearch && matchesDifficulty && matchesCategory && matchesStatus;
  }) : [];

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'Beginner': return 'text-green-500';
      case 'Intermediate': return 'text-yellow-500';
      case 'Advanced': return 'text-orange-500';
      case 'Expert': return 'text-red-500';
      default: return 'text-gray-500';
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-green-400 text-xl">Loading games...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-20 px-4 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl lg:text-4xl font-bold section-header mb-2">
              🎮 Games Management
            </h1>
            <p className="text-gray-400 font-mono">
              Manage CTF challenges and hacking games
            </p>
          </div>
          <Button
            onClick={() => {
              setEditingGame(null);
              resetForm();
              setShowModal(true);
            }}
            className="bg-cyber-green hover:bg-cyber-green/80 text-black font-bold px-6 py-3"
          >
            <Plus className="w-5 h-5 mr-2" />
            Add New Game
          </Button>
        </div>

        {/* Filters */}
        <Card className="bg-[#2C2C2C] border-cyber-green/30 mb-6">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <div>
                <label className="text-cyber-green text-sm font-mono mb-2 block">Search</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <input
                    type="text"
                    placeholder="Search games..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-[#1A1A1A] border border-cyber-green/50 rounded-lg text-white font-mono focus:outline-none focus:ring-2 focus:ring-cyber-green"
                  />
                </div>
              </div>
              
    <div>
                <label className="text-cyber-green text-sm font-mono mb-2 block">Difficulty</label>
                <select
                  value={filterDifficulty}
                  onChange={(e) => setFilterDifficulty(e.target.value)}
                  className="w-full px-4 py-2 bg-[#1A1A1A] border border-cyber-green/50 rounded-lg text-white font-mono focus:outline-none focus:ring-2 focus:ring-cyber-green"
                >
                  <option value="">All Difficulties</option>
                  {difficulties.map(diff => (
                    <option key={diff} value={diff}>{diff}</option>
                  ))}
                </select>
      </div>
              
              <div>
                <label className="text-cyber-green text-sm font-mono mb-2 block">Category</label>
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="w-full px-4 py-2 bg-[#1A1A1A] border border-cyber-green/50 rounded-lg text-white font-mono focus:outline-none focus:ring-2 focus:ring-cyber-green"
                >
                  <option value="">All Categories</option>
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
          </select>
              </div>
              
              <div>
                <label className="text-cyber-green text-sm font-mono mb-2 block">Status</label>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="w-full px-4 py-2 bg-[#1A1A1A] border border-cyber-green/50 rounded-lg text-white font-mono focus:outline-none focus:ring-2 focus:ring-cyber-green"
                >
                  <option value="">All Status</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
          </select>
        </div>
              
              <div className="flex items-end">
                <Button
                  onClick={() => {
                    setSearchTerm('');
                    setFilterDifficulty('');
                    setFilterCategory('');
                    setFilterStatus('');
                  }}
                  variant="outline"
                  className="w-full border-cyber-green text-cyber-green hover:bg-cyber-green hover:text-black font-mono"
                >
                  <Filter className="w-4 h-4 mr-2" />
                  Clear Filters
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Games Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          <AnimatePresence>
            {filteredGames.map((game, index) => (
              <motion.div
                key={game._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className={`bg-[#2C2C2C] border-cyber-green/30 hover:border-cyber-green/60 transition-all duration-300 ${
                  !game.isActive ? 'opacity-60' : ''
                }`}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-cyber-green text-lg mb-2 font-mono">
                          {game.title}
                        </CardTitle>
                        <p className="text-gray-400 text-sm mb-3 line-clamp-2">
                          {game.description}
                        </p>
                        <div className="flex items-center gap-2 mb-2">
                          <span className={`text-xs font-bold px-2 py-1 rounded ${getDifficultyColor(game.difficulty)} bg-black/50`}>
                            {game.difficulty}
                          </span>
                          <span className="text-xs text-blue-400 bg-blue-400/20 px-2 py-1 rounded">
                            {game.category}
                          </span>
                          {!game.isActive && (
                            <span className="text-xs text-red-400 bg-red-400/20 px-2 py-1 rounded">
                              Inactive
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  
                  <CardContent>
                    <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                      <div className="flex items-center gap-2">
                        <Trophy className="w-4 h-4 text-yellow-400" />
                        <span className="text-yellow-400 font-bold">{game.rewardCubes} Cubes</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Zap className="w-4 h-4 text-green-400" />
                        <span className="text-green-400 font-bold">{game.rewardXP} XP</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-blue-400" />
                        <span className="text-blue-400">{game.timeLimit} min</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-purple-400" />
                        <span className="text-purple-400">{game.stats.totalCompletions}</span>
                      </div>
                    </div>
                    
                    <div className="flex gap-2">
                      <Button
                        onClick={() => handleEdit(game)}
                        size="sm"
                        className="flex-1 bg-blue-500 hover:bg-blue-600 text-white"
                      >
                        <Edit className="w-4 h-4 mr-1" />
                        Edit
                      </Button>
                      <Button
                        onClick={() => handleDelete(game._id)}
                        size="sm"
                        variant="outline"
                        className="border-red-400 text-red-400 hover:bg-red-400 hover:text-white"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-green-400 text-green-400 hover:bg-green-400 hover:text-black"
                        onClick={() => window.open(`/games/${game.slug}`, '_blank')}
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {filteredGames.length === 0 && (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🎮</div>
            <h3 className="text-xl text-gray-400 mb-2">No games found</h3>
            <p className="text-gray-500">Try adjusting your filters or add a new game</p>
          </div>
        )}
      </div>

      {/* Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-[#2C2C2C] rounded-xl border border-cyber-green/30 w-full max-w-4xl max-h-[90vh] overflow-y-auto"
            >
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold section-header">
                    {editingGame ? 'Edit Game' : 'Add New Game'}
                  </h2>
                  <Button
                    onClick={() => setShowModal(false)}
                    variant="outline"
                    size="sm"
                    className="border-green-400 text-green-400 hover:bg-green-400 hover:text-black"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="text-cyber-green text-sm font-mono mb-2 block">Title</label>
                      <input
                        type="text"
                        value={formData.title}
                        onChange={(e) => setFormData({...formData, title: e.target.value})}
                        className="w-full px-4 py-2 bg-[#1A1A1A] border border-cyber-green/50 rounded text-white font-mono focus:outline-none focus:ring-2 focus:ring-cyber-green"
                        required
                      />
                    </div>

                    <div>
                      <label className="text-cyber-green text-sm font-mono mb-2 block">Slug</label>
                      <input
                        type="text"
                        value={formData.slug}
                        onChange={(e) => setFormData({...formData, slug: e.target.value})}
                        className="w-full px-4 py-2 bg-[#1A1A1A] border border-cyber-green/50 rounded text-white font-mono focus:outline-none focus:ring-2 focus:ring-cyber-green"
                        placeholder="my-awesome-game"
                        required
                      />
                    </div>
                    
                    <div>
                      <label className="text-cyber-green text-sm font-mono mb-2 block">Difficulty</label>
                      <select
                        value={formData.difficulty}
                        onChange={(e) => setFormData({...formData, difficulty: e.target.value as any})}
                        className="w-full px-4 py-2 bg-[#1A1A1A] border border-cyber-green/50 rounded text-white font-mono focus:outline-none focus:ring-2 focus:ring-cyber-green"
                        required
                      >
                        {difficulties.map(diff => (
                          <option key={diff} value={diff}>{diff}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-cyber-green text-sm font-mono mb-2 block">Category</label>
                      <select
                        value={formData.category}
                        onChange={(e) => setFormData({...formData, category: e.target.value})}
                        className="w-full px-4 py-2 bg-[#1A1A1A] border border-cyber-green/50 rounded text-white font-mono focus:outline-none focus:ring-2 focus:ring-cyber-green"
                        required
                      >
                        {categories.map(cat => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-cyber-green text-sm font-mono mb-2 block">Reward Cubes</label>
                      <input
                        type="number"
                        value={formData.rewardCubes}
                        onChange={(e) => setFormData({...formData, rewardCubes: parseInt(e.target.value)})}
                        className="w-full px-4 py-2 bg-[#1A1A1A] border border-cyber-green/50 rounded text-white font-mono focus:outline-none focus:ring-2 focus:ring-cyber-green"
                        min="0"
                        required
                      />
                    </div>
                    
                    <div>
                      <label className="text-cyber-green text-sm font-mono mb-2 block">Reward XP</label>
                      <input
                        type="number"
                        value={formData.rewardXP}
                        onChange={(e) => setFormData({...formData, rewardXP: parseInt(e.target.value)})}
                        className="w-full px-4 py-2 bg-[#1A1A1A] border border-cyber-green/50 rounded text-white font-mono focus:outline-none focus:ring-2 focus:ring-cyber-green"
                        min="0"
                        required
                      />
                    </div>

                    <div>
                      <label className="text-cyber-green text-sm font-mono mb-2 block">Time Limit (minutes)</label>
                      <input
                        type="number"
                        value={formData.timeLimit}
                        onChange={(e) => setFormData({...formData, timeLimit: parseInt(e.target.value)})}
                        className="w-full px-4 py-2 bg-[#1A1A1A] border border-cyber-green/50 rounded text-white font-mono focus:outline-none focus:ring-2 focus:ring-cyber-green"
                        min="1"
                        required
                      />
                    </div>

                    <div>
                      <label className="text-cyber-green text-sm font-mono mb-2 block">HTML File Path</label>
                      <input
                        type="text"
                        value={formData.htmlFile}
                        onChange={(e) => setFormData({...formData, htmlFile: e.target.value})}
                        className="w-full px-4 py-2 bg-[#1A1A1A] border border-cyber-green/50 rounded text-white font-mono focus:outline-none focus:ring-2 focus:ring-cyber-green"
                        placeholder="/games/[slug]/index.html"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-cyber-green text-sm font-mono mb-2 block">Description</label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData({...formData, description: e.target.value})}
                      className="w-full px-4 py-2 bg-[#1A1A1A] border border-cyber-green/50 rounded text-white font-mono focus:outline-none focus:ring-2 focus:ring-cyber-green"
                      rows={3}
                      required
                    />
                  </div>

                  <div>
                    <label className="text-cyber-green text-sm font-mono mb-2 block">Flag</label>
                    <input
                      type="text"
                      value={formData.flag}
                      onChange={(e) => setFormData({...formData, flag: e.target.value})}
                      className="w-full px-4 py-2 bg-[#1A1A1A] border border-cyber-green/50 rounded text-white font-mono focus:outline-none focus:ring-2 focus:ring-cyber-green"
                      placeholder="flag{example_flag_here}"
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="text-cyber-green text-sm font-mono mb-2 block">Hint (Optional)</label>
                    <input
                      type="text"
                      value={formData.hint}
                      onChange={(e) => setFormData({...formData, hint: e.target.value})}
                      className="w-full px-4 py-2 bg-[#1A1A1A] border border-cyber-green/50 rounded text-white font-mono focus:outline-none focus:ring-2 focus:ring-cyber-green"
                      placeholder="A helpful hint for players"
                    />
                  </div>

                  <div>
                    <label className="text-cyber-green text-sm font-mono mb-2 block">Tags (comma-separated)</label>
                    <input
                      type="text"
                      value={formData.tags.join(', ')}
                      onChange={(e) => setFormData({...formData, tags: e.target.value.split(',').map(tag => tag.trim()).filter(tag => tag)})}
                      className="w-full px-4 py-2 bg-[#1A1A1A] border border-cyber-green/50 rounded text-white font-mono focus:outline-none focus:ring-2 focus:ring-cyber-green"
                      placeholder="web, xss, javascript"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="isActive"
                      checked={formData.isActive}
                      onChange={(e) => setFormData({...formData, isActive: e.target.checked})}
                      className="w-4 h-4 text-cyber-green bg-[#1A1A1A] border-cyber-green/50 rounded focus:ring-cyber-green"
                    />
                    <label htmlFor="isActive" className="text-cyber-green text-sm font-mono">
                      Active (visible to players)
                    </label>
                  </div>
                  
                  <div className="flex gap-4 pt-4">
                    <Button
                      type="submit"
                      className="flex-1 bg-cyber-green hover:bg-cyber-green/80 text-black font-bold font-mono"
                    >
                      <Save className="w-4 h-4 mr-2" />
                      {editingGame ? 'Update Game' : 'Create Game'}
                    </Button>
                    <Button
                      type="button"
                      onClick={() => setShowModal(false)}
                      variant="outline"
                      className="border-cyber-green/50 text-cyber-green hover:bg-cyber-green hover:text-black font-mono"
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminGames; 