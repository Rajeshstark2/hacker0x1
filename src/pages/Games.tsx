import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  TrophyIcon as Trophy,
  BoltIcon as Zap,
  ClockIcon as Clock,
  UserIcon as User,
  StarIcon as Star,
  PlayIcon as Play,
  MagnifyingGlassIcon as Search,
  FunnelIcon as Filter,
  ArrowsPointingOutIcon as Target,
  TrophyIcon as Award,
  ArrowTrendingUpIcon as TrendingUp,
  ChartBarIcon as BarChart3,
  ShieldCheckIcon as Shield,
  StarIcon as Crown
} from '@heroicons/react/24/outline';
import {
  HTBCard,
  HTBCardHeader,
  HTBCardContent,
  HTBCardFooter,
  HTBCardTitle,
  HTBCardDescription,
  HTBCardButton,
} from '@/components/ui/htb-card';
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
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [userStats, setUserStats] = useState<any | null>(null);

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

  // Fetch leaderboard from backend
  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const response = await fetchWithAuth('/api/users/leaderboard?by=xp&limit=5');
        if (response.ok) {
          const data = await response.json();
          setLeaderboard(data);
        }
      } catch (err) {
        console.error('Error fetching leaderboard:', err);
      }
    };
    fetchLeaderboard();
  }, [fetchWithAuth]);

  // Fetch user stats for sidebar
  useEffect(() => {
    const fetchStats = async () => {
      if (!user?._id) return;
      try {
        const response = await fetchWithAuth(`/api/users/${user._id}/stats`);
        if (response.ok) {
          const data = await response.json();
          setUserStats(data);
        }
      } catch (err) {
        console.error('Error fetching user stats:', err);
      }
    };
    fetchStats();
  }, [user, fetchWithAuth]);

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

  const isValidImageUrl = (str: string | null | undefined) => !!str && (str.startsWith('http') || str.startsWith('data:image'));
  const isEmoji = (str: string | null | undefined) => !!str && str.length <= 4 && /\p{Emoji}/u.test(str);

  if (loading) {
    return (
      <div className="min-h-screen bg-background pt-20 flex items-center justify-center">
        <div className="text-green-400 text-xl">Loading games...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pt-16 sm:pt-20">
      <div className="container mx-auto px-4 py-6 sm:py-8">
        {/* Header - Mobile Optimized */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8 sm:mb-12"
        >
          <h1 className="text-3xl sm:text-4xl md:text-6xl font-bold mb-4 font-identity-primary text-white">
            🎮 Hacker Games
          </h1>
          <p className="text-base sm:text-xl text-gray-400 font-mono px-4">
            Challenge yourself with timed cybersecurity puzzles
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          {/* Games Section */}
          <div className="lg:col-span-2 space-y-4 sm:space-y-6">
            {/* Featured Challenge - HTB Style */}
            {games.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <HTBCard variant="featured">
                <HTBCardHeader>
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                    <div>
                        <HTBCardTitle className="text-xl sm:text-2xl">🏆 Featured Challenge</HTBCardTitle>
                        <p className="text-gray-400 font-mono text-sm sm:text-base">{games[0].title}</p>
                    </div>
                    <div className="text-left sm:text-right">
                        <div className="text-xl sm:text-2xl font-bold text-yellow-500 font-mono">{games[0].rewardXP} XP</div>
                        <div className="text-sm text-gray-400 font-mono">{games[0].rewardCubes} Cubes</div>
                    </div>
                  </div>
                </HTBCardHeader>
                <HTBCardContent>
                  <HTBCardDescription className="mb-4">
                      {games[0].description}
                  </HTBCardDescription>
                </HTBCardContent>
                <HTBCardFooter>
                    <HTBCardButton
                      variant="primary"
                      onClick={() => navigate(`/games/${games[0].slug}`)}
                    >
                    <Play className="h-4 w-4 mr-2" />
                    Accept Challenge
                  </HTBCardButton>
                  </HTBCardFooter>
                </HTBCard>
              </motion.div>
            )}

            {/* Filters - Mobile Optimized */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <HTBCard>
                <HTBCardContent className="p-4 sm:p-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label className="text-[#4A7043] text-sm font-mono mb-2 block">Search</label>
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <input
                          type="text"
                          placeholder="Search games..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="w-full pl-10 pr-4 py-2 bg-black/50 border border-[#4A7043]/30 rounded text-white font-mono focus:outline-none focus:ring-2 focus:ring-[#4A7043] focus:border-[#5B8A56]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-[#4A7043] text-sm font-mono mb-2 block">Difficulty</label>
                      <select
                        value={filterDifficulty}
                        onChange={(e) => setFilterDifficulty(e.target.value)}
                        className="w-full px-4 py-2 bg-black/50 border border-[#4A7043]/30 rounded text-white font-mono focus:outline-none focus:ring-2 focus:ring-[#4A7043] focus:border-[#5B8A56]"
                      >
                        <option value="">All Difficulties</option>
                        {difficulties.map(diff => (
                          <option key={diff} value={diff}>{diff}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-[#4A7043] text-sm font-mono mb-2 block">Category</label>
                      <select
                        value={filterCategory}
                        onChange={(e) => setFilterCategory(e.target.value)}
                        className="w-full px-4 py-2 bg-black/50 border border-[#4A7043]/30 rounded text-white font-mono focus:outline-none focus:ring-2 focus:ring-[#4A7043] focus:border-[#5B8A56]"
                      >
                        <option value="">All Categories</option>
                        {categories.map(cat => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-end">
                      <HTBCardButton
                        onClick={() => {
                          setSearchTerm('');
                          setFilterDifficulty('');
                          setFilterCategory('');
                        }}
                        variant="outline"
                        className="w-full"
                      >
                        <Filter className="w-4 h-4 mr-2" />
                        Clear Filters
                      </HTBCardButton>
                    </div>
                  </div>
                </HTBCardContent>
              </HTBCard>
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
                    {leaderboard.length === 0 ? (
                      <div className="text-center text-muted-foreground">No leaderboard data</div>
                    ) : (
                      leaderboard.map((player, index) => {
                        let avatar: React.ReactNode = <div className="text-2xl">👤</div>;
                        if (player.profileImage) {
                          if (isValidImageUrl(player.profileImage)) {
                            avatar = <img src={player.profileImage} alt={player.name || player.username} className="w-8 h-8 rounded-full object-cover border border-primary/40" />;
                          } else if (isEmoji(player.profileImage)) {
                            avatar = <div className="text-2xl">{player.profileImage}</div>;
                          }
                        }
                        return (
                          <div key={player._id || player.rank} className="flex items-center gap-3 p-2 rounded hover:bg-black/20">
                            {avatar}
                            <div className="flex-1">
                              <div className="font-bold text-white">{player.name || player.username}</div>
                              <div className="text-sm text-muted-foreground">{player.xp} XP</div>
                            </div>
                            <div className="text-right">
                              <div className="text-lg font-bold text-primary">#{player.rank}</div>
                            </div>
                          </div>
                        );
                      })
                    )}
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
                    {badges.map((badge) => {
                      // Example dynamic unlocks based on user progress
                      const completedCount = userProgress.filter(p => p.isCompleted).length;
                      let unlocked = badge.unlocked;
                      if (badge.name === 'Speed Demon') unlocked = completedCount >= 10;
                      if (badge.name === 'Perfect Score') unlocked = completedCount >= 1; // Replace with real 100% condition if available
                      if (badge.name === 'Streak Master') unlocked = completedCount >= 5;
                      if (badge.name === 'Crypto King') unlocked = games.filter(g => g.category === 'Cryptography').every(g => isGameCompleted(g._id));
                      return (
                        <div
                          key={badge.name}
                          className={`p-3 rounded border ${getBadgeColor(badge.rarity)} ${!unlocked ? 'opacity-50' : ''}`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-2xl">{badge.icon}</span>
                            <div className="flex-1">
                              <div className="font-bold text-white">{badge.name}</div>
                              <div className="text-xs text-muted-foreground">{badge.description}</div>
                            </div>
                            {unlocked && <div className="text-green-400">✓</div>}
                          </div>
                        </div>
                      );
                    })}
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
                      <span className="text-primary font-bold">{userStats ? userStats.gamesCompleted || userProgress.filter(p => p.isCompleted).length : userProgress.filter(p => p.isCompleted).length}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Total Attempts</span>
                      <span className="text-primary font-bold">{userStats ? userStats.totalAttempts || userProgress.reduce((sum, p) => sum + p.attempts, 0) : userProgress.reduce((sum, p) => sum + p.attempts, 0)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Success Rate</span>
                      <span className="text-primary font-bold">
                        {userStats && userStats.totalAttempts > 0
                          ? Math.round((userStats.gamesCompleted / userStats.totalAttempts) * 100)
                          : userProgress.length > 0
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
