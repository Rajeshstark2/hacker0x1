import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  PlayIcon as Play,
  FlagIcon as Flag,
  ClockIcon as Clock,
  TrophyIcon as Trophy,
  BoltIcon as Zap,
  ArrowsPointingOutIcon as Target,
  ExclamationTriangleIcon as AlertCircle,
  CheckCircleIcon as CheckCircle,
  XCircleIcon as XCircle,
  EyeIcon as Eye,
  EyeSlashIcon as EyeOff,
  ArrowPathIcon as RotateCcw,
  HomeIcon as Home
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
  timeLimit: number;
  tags: string[];
  hint?: string;
  stats: {
    totalAttempts: number;
    totalCompletions: number;
    averageTime: number;
  };
  htmlFile?: string;
}

interface UserProgress {
  _id: string;
  gameId: string;
  isCompleted: boolean;
  attempts: number;
  timeSpent: number;
  completedAt?: string;
}

const GameDetail = () => {
  const { gameSlug } = useParams<{ gameSlug: string }>();
  const navigate = useNavigate();
  const { fetchWithAuth, user } = useAuth();
  const [game, setGame] = useState<Game | null>(null);
  const [userProgress, setUserProgress] = useState<UserProgress | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [flag, setFlag] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [timeSpent, setTimeSpent] = useState(0);
  const [showFlag, setShowFlag] = useState(false);

  useEffect(() => {
    console.log('GameDetail mounted with slug:', gameSlug);
    if (gameSlug) {
      fetchGame();
      fetchUserProgress();
      startTimer();
    }
  }, [gameSlug]);

  const fetchGame = async () => {
    try {
      console.log('Fetching game with slug:', gameSlug);
      
      // Try with auth first
      let response = await fetchWithAuth(`/api/games/${gameSlug}`);
      console.log('Response status:', response.status);
      
      // If auth fails, try without auth
      if (!response.ok && response.status === 401) {
        console.log('Auth failed, trying without auth...');
        response = await fetch(`/api/games/${gameSlug}`);
        console.log('Public response status:', response.status);
      }
      
      if (response.ok) {
        const data = await response.json();
        console.log('Game data:', data);
        setGame(data);
      } else {
        const errorData = await response.json();
        console.error('Game fetch error:', errorData);
        setMessage({ type: 'error', text: errorData.error || 'Game not found' });
      }
    } catch (error) {
      console.error('Error fetching game:', error);
      setMessage({ type: 'error', text: 'Failed to load game' });
    } finally {
      setLoading(false);
    }
  };

  const fetchUserProgress = async () => {
    if (!user) return;
    
    try {
      const response = await fetchWithAuth(`/api/games/progress/${game?._id}`);
      if (response.ok) {
        const data = await response.json();
        setUserProgress(data);
      }
    } catch (error) {
      console.error('Error fetching progress:', error);
    }
  };

  const startTimer = () => {
    const interval = setInterval(() => {
      setTimeSpent(prev => prev + 1);
    }, 60000); // Update every minute

    return () => clearInterval(interval);
  };

  const handleSubmitFlag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!flag.trim() || !game) return;

    setSubmitting(true);
    setMessage(null);

    try {
      const response = await fetchWithAuth('/api/games/submit-flag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameId: game._id,
          flag: flag.trim()
        })
      });

      const data = await response.json();

      if (data.success) {
        setMessage({ type: 'success', text: data.message });
        setFlag('');
        // Refresh user progress
        fetchUserProgress();
        // Update user's cube balance in context
        if (user) {
          // You might want to update the user context here
        }
      } else {
        setMessage({ type: 'error', text: data.message });
        if (data.hint) {
          setShowHint(true);
        }
      }
    } catch (error) {
      console.error('Error submitting flag:', error);
      setMessage({ type: 'error', text: 'Failed to submit flag' });
    } finally {
      setSubmitting(false);
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'Beginner': return 'text-green-500';
      case 'Intermediate': return 'text-yellow-500';
      case 'Advanced': return 'text-orange-500';
      case 'Expert': return 'text-red-500';
      default: return 'text-primary';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background pt-20 flex items-center justify-center">
        <div className="text-center">
          <div className="text-green-400 text-xl mb-4">Loading game...</div>
          <div className="text-gray-400 text-sm">Slug: {gameSlug}</div>
          <div className="text-gray-400 text-sm">User: {user ? 'Logged in' : 'Not logged in'}</div>
        </div>
      </div>
    );
  }

  if (!game) {
    return (
      <div className="min-h-screen bg-background pt-20 flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">🎮</div>
          <h2 className="text-2xl text-red-400 mb-4">Game Not Found</h2>
          <Button onClick={() => navigate('/games')}>
            <Home className="w-4 h-4 mr-2" />
            Back to Games
          </Button>
        </div>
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
          className="mb-8"
        >
          <div className="flex items-center justify-between mb-4">
            <Button
              onClick={() => navigate('/games')}
              variant="outline"
              className="border-primary text-primary hover:bg-primary hover:text-black"
            >
              <Home className="w-4 h-4 mr-2" />
              Back to Games
            </Button>
            {userProgress?.isCompleted && (
              <div className="flex items-center gap-2 text-green-400">
                <CheckCircle className="w-5 h-5" />
                <span className="font-bold">Completed!</span>
              </div>
            )}
          </div>
          
          <h1 className="text-4xl lg:text-5xl font-bold text-white mb-4">
            {game.title}
          </h1>
          
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <span className={`font-bold ${getDifficultyColor(game.difficulty)}`}>
              {game.difficulty}
            </span>
            <span className="text-blue-400 bg-blue-400/20 px-2 py-1 rounded">
              {game.category}
            </span>
            <span className="text-yellow-400 flex items-center gap-1">
              <Clock className="w-4 h-4" />
              {game.timeLimit} min
            </span>
            <span className="text-green-400 flex items-center gap-1">
              <Trophy className="w-4 h-4" />
              {game.rewardCubes} Cubes
            </span>
            <span className="text-purple-400 flex items-center gap-1">
              <Zap className="w-4 h-4" />
              {game.rewardXP} XP
            </span>
          </div>
        </motion.div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Game Description */}
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-2"
          >
            <Card className="glass-card border-primary/20 mb-6">
              <CardHeader>
                <CardTitle className="text-primary flex items-center gap-2">
                  <Target className="w-5 h-5" />
                  Challenge Description
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4 leading-relaxed">
                  {game.description}
                </p>
                
                {game.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {game.tags.map((tag, index) => (
                      <span
                        key={index}
                        className="text-xs bg-primary/20 text-primary px-2 py-1 rounded"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Game Interface Section - Redesigned */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-12"
            >
              <div className="relative w-full max-w-5xl mx-auto rounded-2xl bg-gradient-to-br from-[#101c11] via-[#181f2a] to-[#101c11] shadow-2xl border-2 border-cyan-400/40 p-0 overflow-hidden">
                {/* Header Bar */}
                <div className="flex items-center justify-between px-6 py-4 bg-[#0a0a0a]/80 border-b-2 border-cyan-400/30">
                  <div className="flex items-center gap-3">
                    <span className="text-cyan-400 text-2xl font-mono font-bold drop-shadow">{game.title}</span>
                    {userProgress?.isCompleted && (
                      <span className="ml-2 px-3 py-1 rounded-full bg-green-500/20 text-green-400 font-bold text-xs flex items-center gap-1">
                        <CheckCircle className="w-4 h-4" /> Completed
                      </span>
                    )}
                    <span className={`ml-2 px-3 py-1 rounded-full font-bold text-xs ${getDifficultyColor(game.difficulty)} bg-black/40`}>{game.difficulty}</span>
                    <span className="ml-2 px-3 py-1 rounded-full text-blue-400 bg-blue-400/10 font-bold text-xs">{game.category}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button size="icon" variant="ghost" onClick={() => window.location.reload()} title="Reload Game">
                      <RotateCcw className="w-5 h-5 text-cyan-400" />
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => window.open(`/games/${game.slug}/index.html`, '_blank')} title="Open in New Tab">
                      <Eye className="w-5 h-5 text-cyan-400" />
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => {
                      const iframe = document.getElementById('game-iframe') as HTMLIFrameElement;
                      if (iframe && iframe.requestFullscreen) iframe.requestFullscreen();
                    }} title="Fullscreen">
                      <Target className="w-5 h-5 text-cyan-400" />
                    </Button>
                  </div>
                </div>
                {/* Neon Glowing Border */}
                <div className="relative">
                  <div className="absolute inset-0 pointer-events-none z-10 rounded-2xl border-4 border-cyan-400/40 shadow-[0_0_32px_8px_#00fff7cc] animate-pulse-slow" />
                  <iframe
                    id="game-iframe"
                    src={game.htmlFile?.startsWith('http') ? game.htmlFile : `/games/${game.htmlFile}`}
                    className="w-full h-[70vh] min-h-[500px] rounded-b-2xl bg-black"
                    title={game.title}
                    sandbox="allow-scripts allow-same-origin"
                    style={{ border: 'none', zIndex: 20, position: 'relative' }}
                  />
                </div>
              </div>
            </motion.div>
          </motion.div>

          {/* Sidebar */}
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="space-y-6"
          >
            {/* Flag Submission */}
            <Card className="glass-card border-primary/20">
              <CardHeader>
                <CardTitle className="text-primary flex items-center gap-2">
                  <Flag className="w-5 h-5" />
                  Submit Flag
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmitFlag} className="space-y-4">
                  <div>
                    <label className="text-primary text-sm font-mono mb-2 block">
                      Flag
                    </label>
                    <div className="relative">
                      <input
                        type={showFlag ? 'text' : 'password'}
                        value={flag}
                        onChange={(e) => setFlag(e.target.value)}
                        placeholder="flag{your_flag_here}"
                        className="w-full px-4 py-2 bg-black border border-primary rounded text-white font-mono focus:outline-none focus:ring-2 focus:ring-primary pr-10"
                        disabled={userProgress?.isCompleted}
                      />
                      <button
                        type="button"
                        onClick={() => setShowFlag(!showFlag)}
                        className="absolute right-2 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-primary"
                      >
                        {showFlag ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    disabled={submitting || userProgress?.isCompleted || !flag.trim()}
                    className="w-full font-mono"
                  >
                    {submitting ? (
                      <>
                        <RotateCcw className="w-4 h-4 mr-2 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <Flag className="w-4 h-4 mr-2" />
                        Submit Flag
                      </>
                    )}
                  </Button>

                  {userProgress?.isCompleted && (
                    <div className="text-center p-3 bg-green-500/20 border border-green-500/30 rounded">
                      <CheckCircle className="w-5 h-5 text-green-400 mx-auto mb-2" />
                      <p className="text-green-400 font-bold">Challenge Completed!</p>
                      <p className="text-sm text-green-300">
                        +{game.rewardXP} XP, +{game.rewardCubes} Cubes
                      </p>
                    </div>
                  )}
                </form>
              </CardContent>
            </Card>

            {/* Progress Stats */}
            <Card className="glass-card border-primary/20">
              <CardHeader>
                <CardTitle className="text-primary">Your Progress</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Attempts</span>
                    <span className="text-primary font-bold">
                      {userProgress?.attempts || 0}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Time Spent</span>
                    <span className="text-primary font-bold">
                      {Math.floor((userProgress?.timeSpent || 0) + timeSpent / 60)} min
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Status</span>
                    <span className={`font-bold ${
                      userProgress?.isCompleted ? 'text-green-400' : 'text-yellow-400'
                    }`}>
                      {userProgress?.isCompleted ? 'Completed' : 'In Progress'}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Game Stats */}
            <Card className="glass-card border-primary/20">
              <CardHeader>
                <CardTitle className="text-primary">Game Statistics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Attempts</span>
                    <span className="text-primary font-bold">
                      {game.stats.totalAttempts}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Completions</span>
                    <span className="text-primary font-bold">
                      {game.stats.totalCompletions}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Success Rate</span>
                    <span className="text-primary font-bold">
                      {game.stats.totalAttempts > 0 
                        ? Math.round((game.stats.totalCompletions / game.stats.totalAttempts) * 100)
                        : 0}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Avg Time</span>
                    <span className="text-primary font-bold">
                      {game.stats.averageTime || 0} min
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Messages */}
        <AnimatePresence>
          {message && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className={`fixed bottom-4 right-4 p-4 rounded-lg shadow-lg max-w-md ${
                message.type === 'success' 
                  ? 'bg-green-500/90 text-white' 
                  : message.type === 'error'
                  ? 'bg-red-500/90 text-white'
                  : 'bg-blue-500/90 text-white'
              }`}
            >
              <div className="flex items-center gap-2">
                {message.type === 'success' && <CheckCircle className="w-5 h-5" />}
                {message.type === 'error' && <XCircle className="w-5 h-5" />}
                {message.type === 'info' && <AlertCircle className="w-5 h-5" />}
                <span className="font-mono">{message.text}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Hint */}
        <AnimatePresence>
          {showHint && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            >
              <motion.div className="bg-[#232b39] rounded-lg border border-yellow-400/30 p-6 max-w-md">
                <div className="flex items-center gap-2 mb-4">
                  <AlertCircle className="w-6 h-6 text-yellow-400" />
                  <h3 className="text-xl font-bold text-yellow-400">Hint</h3>
                </div>
                <p className="text-white mb-4">
                  {game.hint || "Look carefully at the challenge. Sometimes the answer is hidden in plain sight!"}
                </p>
                <Button
                  onClick={() => setShowHint(false)}
                  className="w-full bg-yellow-500 hover:bg-yellow-600 text-black"
                >
                  Got it!
                </Button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default GameDetail; 