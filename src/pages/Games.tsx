import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Trophy, Zap, Clock, User, Star, Play, Search, Filter,
  Target, Award, TrendingUp, BarChart3, Crown, Shield
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';

interface Game {
  _id: string;
  title: string;
  slug: string;
  description: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';
  category: string;
  rewardCubes: number;
  rewardXP: number;
  timeLimit: number;
  tags: string[];
  stats: {
    totalAttempts: number;
    totalCompletions: number;
    averageTime: number;
  };
  createdAt: string;
}

interface UserProgress {
  _id: string;
  gameId: string;
  isCompleted: boolean;
  attempts: number;
  timeSpent: number;
  completedAt?: string;
}

const Games = () => {
  const { fetchWithAuth, user } = useAuth();
  const navigate = useNavigate();
  const [games, setGames] = useState<Game[]>([]);
  const [userProgress, setUserProgress] = useState<UserProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDifficulty, setFilterDifficulty] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [selectedGame, setSelectedGame] = useState<number | null>(null);

  const leaderboard = [
    { rank: 1, name: 'CyberNinja', xp: 15420, avatar: '🥷', badge: 'gold' },
    { rank: 2, name: 'HackMaster', xp: 14200, avatar: '👾', badge: 'silver' },
    { rank: 3, name: 'CodeBreaker', xp: 13800, avatar: '🤖', badge: 'bronze' },
    { rank: 4, name: 'VirusHunter', xp: 12500, avatar: '👻', badge: 'none' },
    { rank: 5, name: 'NetWarrior', xp: 11900, avatar: '🔥', badge: 'none' }
  ];

  const badges = [
    { name: 'Speed Demon', description: 'Complete 10 challenges in under 2 minutes each', icon: '⚡', unlocked: true, rarity: 'rare' },
    { name: 'Perfect Score', description: 'Get 100% on any challenge', icon: '🎯', unlocked: true, rarity: 'common' },
    { name: 'Streak Master', description: 'Win 5 challenges in a row', icon: '🔥', unlocked: false, rarity: 'epic' },
    { name: 'Crypto King', description: 'Master all cryptography challenges', icon: '👑', unlocked: false, rarity: 'legendary' }
  ];

  const categories = [
    'Web Security', 'Cryptography', 'Forensics', 'Reverse Engineering',
    'OSINT', 'Network Security', 'Malware Analysis', 'Binary Exploitation'
  ];

  const difficulties = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];

  useEffect(() => {
    fetchGames();
    if (user) {
      fetchUserProgress();
    }
  }, [user]);

  const fetchGames = async () => {
    try {
      const params = new URLSearchParams();
      if (searchTerm) params.append('search', searchTerm);
      if (filterDifficulty) params.append('difficulty', filterDifficulty);
      if (filterCategory) params.append('category', filterCategory);

      const response = await fetchWithAuth(`/api/games?${params}`);
      const data = await response.json();
      setGames(data);
    } catch (error) {
      console.error('Error fetching games:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUserProgress = async () => {
    try {
      const response = await fetchWithAuth('/api/games/user/completed');
      const data = await response.json();
      setUserProgress(data);
    } catch (error) {
      console.error('Error fetching user progress:', error);
    }
  };

  useEffect(() => {
    fetchGames();
  }, [searchTerm, filterDifficulty, filterCategory]);

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'Beginner': return 'text-green-500';
      case 'Intermediate': return 'text-yellow-500';
      case 'Advanced': return 'text-orange-500';
      case 'Expert': return 'text-red-500';
      default: return 'text-primary';
    }
  };

  const getBadgeColor = (rarity: string) => {
    switch (rarity) {
      case 'common': return 'border-gray-500/50 bg-gray-500/10';
      case 'rare': return 'border-blue-500/50 bg-blue-500/10';
      case 'epic': return 'border-purple-500/50 bg-purple-500/10';
      case 'legendary': return 'border-yellow-500/50 bg-yellow-500/10';
      default: return 'border-primary/50 bg-primary/10';
    }
  };

  const isGameCompleted = (gameId: string) => {
    return userProgress.some(progress => progress.gameId === gameId && progress.isCompleted);
  };

  const getGameProgress = (gameId: string) => {
    return userProgress.find(progress => progress.gameId === gameId);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background pt-20 flex items-center justify-center">
        <div className="text-green-400 text-xl">Loading games...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pt-20">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="text-4xl md:text-6xl font-bold mb-4">
            🎮 <span className="text-white drop-shadow-[0_0_8px_rgba(0,255,65,0.8)]">Hacker Games</span>
          </h1>
          <p className="text-xl text-muted-foreground font-mono">
            Challenge yourself with timed cybersecurity puzzles
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Games Section */}
          <div className="lg:col-span-2 space-y-6">
            {/* Featured Challenge */}
            {games.length > 0 && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <Card className="glass-card border-primary/20 bg-gradient-to-r from-primary/10 to-secondary/10">
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <div>
                        <CardTitle className="text-2xl text-primary">🏆 Featured Challenge</CardTitle>
                        <p className="text-muted-foreground font-mono">{games[0].title}</p>
                    </div>
                    <div className="text-right">
                        <div className="text-2xl font-bold text-yellow-500">{games[0].rewardXP} XP</div>
                        <div className="text-sm text-muted-foreground">{games[0].rewardCubes} Cubes</div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground mb-4">
                      {games[0].description}
                  </p>
                    <Button 
                      className="font-mono"
                      onClick={() => navigate(`/games/${games[0].slug}`)}
                    >
                    <Play className="h-4 w-4 mr-2" />
                    Accept Challenge
                  </Button>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* Filters */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <Card className="glass-card border-primary/20">
                <CardContent className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                      <label className="text-primary text-sm font-mono mb-2 block">Search</label>
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                        <input
                          type="text"
                          placeholder="Search games..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="w-full pl-10 pr-4 py-2 bg-black border border-primary rounded text-white font-mono focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                      </div>
                    </div>
                    
                    <div>
                      <label className="text-primary text-sm font-mono mb-2 block">Difficulty</label>
                      <select
                        value={filterDifficulty}
                        onChange={(e) => setFilterDifficulty(e.target.value)}
                        className="w-full px-4 py-2 bg-black border border-primary rounded text-white font-mono focus:outline-none focus:ring-2 focus:ring-primary"
                      >
                        <option value="">All Difficulties</option>
                        {difficulties.map(diff => (
                          <option key={diff} value={diff}>{diff}</option>
                        ))}
                      </select>
                    </div>
                    
                    <div>
                      <label className="text-primary text-sm font-mono mb-2 block">Category</label>
                      <select
                        value={filterCategory}
                        onChange={(e) => setFilterCategory(e.target.value)}
                        className="w-full px-4 py-2 bg-black border border-primary rounded text-white font-mono focus:outline-none focus:ring-2 focus:ring-primary"
                      >
                        <option value="">All Categories</option>
                        {categories.map(cat => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    </div>
                    
                    <div className="flex items-end">
                      <Button
                        onClick={() => {
                          setSearchTerm('');
                          setFilterDifficulty('');
                          setFilterCategory('');
                        }}
                        variant="outline"
                        className="w-full border-primary text-primary hover:bg-primary hover:text-black"
                      >
                        <Filter className="w-4 h-4 mr-2" />
                        Clear Filters
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Game Categories */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <h2 className="text-2xl font-bold text-primary mb-6">Game Challenges</h2>
              <div className="grid gap-4">
                {games.map((game, index) => {
                  const progress = getGameProgress(game._id);
                  const completed = isGameCompleted(game._id);
                  
                  return (
                  <motion.div
                      key={game._id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    whileHover={{ scale: 1.02 }}
                    className="group cursor-pointer"
                      onClick={() => setSelectedGame(index)}
                  >
                      <Card className={`glass-card border-primary/20 hover:border-primary/60 transition-all duration-500 ${
                        completed ? 'border-green-500/50 bg-green-500/10' : ''
                      }`}>
                      <CardContent className="p-6">
                        <div className="flex justify-between items-start mb-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                            <h3 className="text-xl font-bold group-hover:text-primary transition-colors">
                              {game.title}
                            </h3>
                                {completed && (
                                  <span className="text-green-400 text-sm font-bold">✓ Completed</span>
                                )}
                              </div>
                            <p className="text-muted-foreground text-sm">{game.description}</p>
                          </div>
                            <div className="flex flex-col items-end gap-2">
                          <span className={`text-sm font-mono ${getDifficultyColor(game.difficulty)}`}>
                            {game.difficulty}
                          </span>
                              <span className="text-xs text-blue-400 bg-blue-400/20 px-2 py-1 rounded">
                                {game.category}
                              </span>
                            </div>
                        </div>

                        <div className="grid grid-cols-4 gap-4 text-sm">
                          <div className="text-center">
                            <Clock className="h-4 w-4 text-primary mx-auto mb-1" />
                              <p className="font-mono">{game.timeLimit} min</p>
                          </div>
                          <div className="text-center">
                            <Zap className="h-4 w-4 text-yellow-500 mx-auto mb-1" />
                              <p className="font-mono">{game.rewardXP} XP</p>
                          </div>
                          <div className="text-center">
                              <Trophy className="h-4 w-4 text-secondary mx-auto mb-1" />
                              <p className="font-mono">{game.rewardCubes}</p>
                          </div>
                          <div className="text-center">
                              <User className="h-4 w-4 text-green-500 mx-auto mb-1" />
                              <p className="font-mono">{game.stats.totalCompletions}</p>
                            </div>
                          </div>

                          {progress && (
                            <div className="mt-3 p-2 bg-black/30 rounded text-xs">
                              <div className="flex justify-between text-muted-foreground">
                                <span>Attempts: {progress.attempts}</span>
                                <span>Time: {progress.timeSpent}min</span>
                                {progress.completedAt && (
                                  <span>Completed: {new Date(progress.completedAt).toLocaleDateString()}</span>
                                )}
                          </div>
                        </div>
                          )}

                        <div className="mt-4 flex gap-2">
                            <Button 
                              className="flex-1 font-mono"
                              onClick={() => navigate(`/games/${game.slug}`)}
                            >
                            <Play className="h-4 w-4 mr-2" />
                              {completed ? 'Replay' : 'Start Game'}
                          </Button>
                          <Button variant="outline" size="icon">
                            <Trophy className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                  );
                })}
              </div>

              {games.length === 0 && (
                <div className="text-center py-12">
                  <div className="text-6xl mb-4">🎮</div>
                  <h3 className="text-xl text-muted-foreground mb-2">No games found</h3>
                  <p className="text-muted-foreground">Try adjusting your filters</p>
                </div>
              )}
            </motion.div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Leaderboard */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
            >
              <Card className="glass-card border-primary/20">
                <CardHeader>
                  <CardTitle className="text-primary flex items-center gap-2">
                    <Crown className="w-5 h-5" />
                    Leaderboard
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {leaderboard.map((player, index) => (
                      <div key={player.rank} className="flex items-center gap-3 p-2 rounded hover:bg-black/20">
                      <div className="text-2xl">{player.avatar}</div>
                      <div className="flex-1">
                          <div className="font-bold text-white">{player.name}</div>
                          <div className="text-sm text-muted-foreground">{player.xp} XP</div>
                      </div>
                      <div className="text-right">
                          <div className="text-lg font-bold text-primary">#{player.rank}</div>
                        {player.badge !== 'none' && (
                            <div className={`text-xs ${player.badge === 'gold' ? 'text-yellow-400' : player.badge === 'silver' ? 'text-gray-400' : 'text-orange-600'}`}>
                              {player.badge}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Badges */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 }}
            >
              <Card className="glass-card border-primary/20">
                <CardHeader>
                  <CardTitle className="text-primary flex items-center gap-2">
                    <Award className="w-5 h-5" />
                    Badges
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                  {badges.map((badge, index) => (
                    <div 
                        key={badge.name}
                        className={`p-3 rounded border ${getBadgeColor(badge.rarity)} ${
                        !badge.unlocked ? 'opacity-50' : ''
                      }`}
                    >
                        <div className="flex items-center gap-2">
                          <span className="text-2xl">{badge.icon}</span>
                        <div className="flex-1">
                            <div className="font-bold text-white">{badge.name}</div>
                            <div className="text-xs text-muted-foreground">{badge.description}</div>
                          </div>
                          {badge.unlocked && (
                            <div className="text-green-400">✓</div>
                        )}
                      </div>
                    </div>
                  ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Stats */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.6 }}
            >
              <Card className="glass-card border-primary/20">
                <CardHeader>
                  <CardTitle className="text-primary flex items-center gap-2">
                    <BarChart3 className="w-5 h-5" />
                    Your Stats
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Games Completed</span>
                      <span className="text-primary font-bold">{userProgress.filter(p => p.isCompleted).length}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Total Attempts</span>
                      <span className="text-primary font-bold">{userProgress.reduce((sum, p) => sum + p.attempts, 0)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Success Rate</span>
                      <span className="text-primary font-bold">
                        {userProgress.length > 0 
                          ? Math.round((userProgress.filter(p => p.isCompleted).length / userProgress.length) * 100)
                          : 0}%
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Games;
