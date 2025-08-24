import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useAuth } from '@/context/AuthContext';
import {
  GiftIcon,
  SparklesIcon as Sparkles,
  StarIcon as Star,
  TrophyIcon as Trophy,
  BoltIcon as Zap,
  HeartIcon as Heart,
  CalendarIcon as Calendar,
  ClockIcon as Clock,
  UsersIcon as Users,
  ArrowTrendingUpIcon as TrendingUp,
  TrophyIcon as Award,
  ArrowsPointingOutIcon as Target,
  RocketLaunchIcon as Rocket,
  ChartBarIcon as BarChart3,
  CheckCircleIcon as CheckCircle,
  ShieldCheckIcon as Shield,
  StarIcon as Crown,
  GiftIcon as PartyPopper
} from '@heroicons/react/24/outline';
import { motion, AnimatePresence } from 'framer-motion';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from '@/components/ui/dialog';
import { useCubes } from '@/context/CubesContext';

interface Gift {
  _id: string;
  name: string;
  description: string;
  cubes: number;
  xp: number;
  claimed: boolean;
  message?: string;
}

const Gifts = () => {
  const { user, fetchWithAuth, refreshUserData } = useAuth();
  const { refreshCubes } = useCubes();
  const [gifts, setGifts] = useState<Gift[]>([]);
  const [loading, setLoading] = useState(false);
  const [claimingGifts, setClaimingGifts] = useState<Set<string>>(new Set());
  const [success, setSuccess] = useState<string | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasShownWelcomePopup, setHasShownWelcomePopup] = useState(false);
  const [xpModalOpen, setXpModalOpen] = useState(false);

  // Custom Cube Icon component
  const CubeIcon = ({ className = "", size = 20 }) => (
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

  const fetchGifts = async () => {
    setLoading(true);
    try {
      const res = await fetchWithAuth('/api/gifts');
      const data = await res.json();
      if (!Array.isArray(data)) {
        setError('Failed to load gifts.');
        setGifts([]);
        setLoading(false);
        return;
      }
      setGifts(data);
      setError(null);
      
      // Show welcome popup only once if there are unclaimed gifts
      if (user && data.some((g: Gift) => !g.claimed) && !hasShownWelcomePopup) {
        setShowModal(true);
        setHasShownWelcomePopup(true);
        localStorage.setItem('giftWelcomeShown', 'true');
      }
    } catch (e) {
      setError('Failed to load gifts.');
      setGifts([]);
    }
    setLoading(false);
  };

  useEffect(() => {
    // Check if welcome popup has been shown before
    const welcomeShown = localStorage.getItem('giftWelcomeShown');
    if (welcomeShown === 'true') {
      setHasShownWelcomePopup(true);
    }
    
    if (user) {
      fetchGifts();
    }
    // eslint-disable-next-line
  }, [user]);

  const handleClaim = async (giftId: string) => {
    if (claimingGifts.has(giftId)) {
      return;
    }

    setClaimingGifts(prev => new Set(prev).add(giftId));

    try {
      console.log('Attempting to claim gift:', giftId);
      console.log('User:', user);

      const res = await fetchWithAuth(`/api/gifts/${giftId}/claim`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      console.log('Response status:', res.status);
      console.log('Response headers:', res.headers);

      const data = await res.json();
      console.log('Response data:', data);

      if (res.ok) {
        // Update success message with earned rewards
        const rewardText = [];
        if (data.gift?.cubes) rewardText.push(`+${data.gift.cubes} cubes`);
        if (data.gift?.xp) rewardText.push(`+${data.gift.xp} XP`);

        setSuccess(`Gift claimed successfully! Earned: ${rewardText.join(', ')}`);
        setShowConfetti(true);
        setTimeout(() => setShowConfetti(false), 3000);

        // Update gift status
        setGifts(prevGifts =>
          prevGifts.map(gift =>
            gift._id === giftId
              ? { ...gift, claimed: true }
              : gift
          )
        );

        // Refresh user data to update cubes and XP balance
        if (refreshUserData) {
          await refreshUserData();
        }

        // Also refresh the cubes context
        if (refreshCubes) {
          await refreshCubes();
        }

        setTimeout(() => setSuccess(null), 4000);
      } else {
        setError(data.message || 'Could not claim gift.');
        setTimeout(() => setError(null), 4000);
      }
    } catch (err) {
      console.error('Gift claim error:', err);
      setError('Network error. Please try again.');
      setTimeout(() => setError(null), 4000);
    } finally {
      setClaimingGifts(prev => {
        const newSet = new Set(prev);
        newSet.delete(giftId);
        return newSet;
      });
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-indigo-100 dark:from-gray-900 dark:via-blue-900 dark:to-indigo-900">
      <div className="container mx-auto py-12 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <Card className="max-w-lg mx-auto bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border-0 shadow-2xl">
              <CardHeader className="text-center">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                  className="mx-auto w-20 h-20 bg-gradient-to-r from-purple-400 to-pink-400 rounded-full flex items-center justify-center mb-4"
                >
                  <GiftIcon className="h-10 w-10 text-white" />
                </motion.div>
                <CardTitle className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent font-iceland">
                  Gift Center
                </CardTitle>
          </CardHeader>
          <CardContent>
                <p className="text-gray-600 dark:text-gray-300 mb-6">
                  Please log in to view and claim your exclusive gifts and rewards!
                </p>
                <Button className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white">
                  Login to Continue
                </Button>
          </CardContent>
        </Card>
          </motion.div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-pink-50 dark:from-red-900/20 dark:to-pink-900/20 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center"
        >
          <div className="text-red-500 font-bold text-xl mb-4">{error}</div>
          <Button onClick={() => window.location.reload()} variant="outline">
            Try Again
          </Button>
        </motion.div>
      </div>
    );
  }

  const unclaimedGifts = Array.isArray(gifts) ? gifts.filter(g => !g.claimed) : [];
  const claimedGifts = Array.isArray(gifts) ? gifts.filter(g => g.claimed) : [];
  const totalGifts = gifts.length;
  const claimedCount = claimedGifts.length;
  const progressPercentage = totalGifts > 0 ? (claimedCount / totalGifts) * 100 : 0;

  return (
    <div className="min-h-screen bg-[#1A1A1A] relative overflow-x-hidden pt-14">

      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
            onClick={() => setShowModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 40 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 40 }}
              className="relative bg-[#181f2a] border-4 border-[#39ff14] rounded-2xl shadow-2xl p-8 w-full max-w-md text-center"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-center gap-2 mb-6">
                <GiftIcon className="w-10 h-10 text-[#39ff14] animate-bounce" />
                <span className="font-mono text-3xl font-bold text-[#39ff14]">Gift</span>
                <span className="font-mono text-3xl font-bold bg-gradient-to-r from-[#00cfff] to-[#a259ff] bg-clip-text text-transparent ml-2">
                  Center
                </span>
                {/* Sparkle icon SVG inline for neon blue */}
                <svg className="w-8 h-8 text-[#00cfff] animate-pulse ml-2" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path d="M12 2v2m0 16v2m10-10h-2M4 12H2m15.07-7.07l-1.41 1.41M6.34 17.66l-1.41 1.41m12.02 0l-1.41-1.41M6.34 6.34L4.93 4.93"/>
                  <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2" fill="none"/>
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-[#39ff14] mb-2 font-mono">
                🎁 You have {unclaimedGifts.length} gift{unclaimedGifts.length > 1 ? 's' : ''} to claim!
              </h2>
              <p className="text-gray-400 font-mono mb-6">
                Click below to view and claim your rewards.
              </p>
              <button
                className="w-full bg-gradient-to-r from-[#39ff14] to-[#00cfff] hover:from-[#00cfff] hover:to-[#a259ff] text-black font-bold py-3 rounded-lg text-lg transition"
                onClick={() => setShowModal(false)} 
              >
                View Gifts
              </button>
              <button
                className="absolute top-4 right-4 text-gray-400 hover:text-white text-2xl"
                onClick={() => setShowModal(false)}
              >
                &times;
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="container mx-auto py-8 px-4 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <div className="flex items-center justify-center gap-3 mb-4">
            <motion.div
              animate={{ rotate: [0, 10, -10, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              <GiftIcon className="h-12 w-12 text-[#80FF00] drop-shadow" />
            </motion.div>
            <h1 className="text-4xl font-extrabold bg-gradient-to-r from-[#80FF00] via-cyan-400 to-purple-500 bg-clip-text text-transparent drop-shadow font-iceland">
              Gift Center
            </h1>
            <motion.div
              animate={{ rotate: [0, -10, 10, 0] }}
              transition={{ duration: 2, repeat: Infinity, delay: 0.5 }}
            >
              <Sparkles className="h-12 w-12 text-cyan-400 drop-shadow" />
            </motion.div>
          </div>
          <p className="text-xl text-cyan-200 mb-6">
            Claim your exclusive rewards and boost your progress!
          </p>
          <Card className="max-w-2xl mx-auto bg-gradient-to-br from-[#2C2C2C] to-[#1A1A1A] border border-cyber-green/30 shadow-xl">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-cyber-green" />
                  <span className="font-semibold text-cyber-green font-mono">Gift Progress</span>
                </div>
                <Badge variant="secondary" className="bg-gradient-to-r from-cyber-green to-cyan-400 text-black font-bold font-mono">
                  {claimedCount}/{totalGifts} Claimed
                </Badge>
              </div>
              <Progress value={progressPercentage} className="h-3 mb-2 bg-[#1A1A1A]" />
              <p className="text-sm text-cyan-400 font-mono">
                {progressPercentage.toFixed(0)}% Complete
              </p>
            </CardContent>
          </Card>
        </motion.div>
        <AnimatePresence>
          {success && (
            <motion.div
              initial={{ opacity: 0, y: -20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.9 }}
              className="max-w-2xl mx-auto mb-6"
            >
              <Card className="bg-gradient-to-r from-green-900/80 to-emerald-900/80 border-green-700">
                <CardContent className="p-4 flex items-center gap-3">
                  <PartyPopper className="h-6 w-6 text-[#80FF00] animate-bounce" />
                  <span className="font-semibold text-[#80FF00]">{success}</span>
                </CardContent>
              </Card>
            </motion.div>
          )}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.9 }}
              className="max-w-2xl mx-auto mb-6"
            >
              <Card className="bg-gradient-to-r from-red-900/80 to-pink-900/80 border-red-700">
                <CardContent className="p-4 flex items-center gap-3">
                  <Zap className="h-6 w-6 text-red-400" />
                  <span className="font-semibold text-red-300">{error}</span>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
            {showConfetti && (
          <div className="fixed inset-0 pointer-events-none z-40">
            {[...Array(50)].map((_, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 1, y: -10, x: Math.random() * window.innerWidth, rotate: 0 }}
                animate={{ opacity: 0, y: window.innerHeight + 100, x: Math.random() * window.innerWidth, rotate: 360 }}
                transition={{ duration: 3 + Math.random() * 2, ease: 'easeOut' }}
                className="absolute"
              >
                <Sparkles className="text-[#80FF00]" size={20 + Math.random() * 10} />
              </motion.div>
                ))}
              </div>
            )}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="max-w-4xl mx-auto mb-12"
        >
          <div className="text-center mb-8">
            <h2 className="text-3xl font-extrabold text-[#80FF00] mb-2 flex items-center justify-center gap-3 drop-shadow font-iceland">
              <Rocket className="h-8 w-8 text-cyan-400" />
              Available Gifts
              <Rocket className="h-8 w-8 text-cyan-400" />
            </h2>
            <p className="text-cyan-200">
              Claim these exclusive rewards to enhance your learning journey
            </p>
          </div>
            {loading ? (
            <div className="text-center py-12">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                className="inline-block"
              >
                <GiftIcon className="h-12 w-12 text-[#80FF00] drop-shadow" />
              </motion.div>
              <p className="mt-4 text-cyan-200">Loading your gifts...</p>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {unclaimedGifts.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="col-span-full text-center py-12"
                >
                  <div className="bg-gradient-to-br from-[#2C2C2C] to-[#1A1A1A] border border-cyber-green/30 rounded-2xl p-8 shadow-xl">
                    <motion.div
                      animate={{ y: [0, -10, 0] }}
                      transition={{ duration: 2, repeat: Infinity }}
                    >
                      <Crown className="h-16 w-16 text-cyber-green mx-auto mb-4" />
                    </motion.div>
                    <h3 className="text-2xl font-extrabold text-cyber-green mb-2 drop-shadow font-mono">
                      All Gifts Claimed! 🎉
                    </h3>
                    <p className="text-gray-300 mb-4">
                      Congratulations! You've claimed all available gifts. Check back later for more rewards!
                    </p>
                    <div className="flex items-center justify-center gap-2 text-cyber-green">
                      <Star className="h-5 w-5" />
                      <span className="font-semibold font-mono">You're a gift master!</span>
                    </div>
                  </div>
                </motion.div>
              ) : (
                unclaimedGifts.map((gift, idx) => (
                  <motion.div
                    key={gift._id}
                    initial={{ opacity: 0, y: 30, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ delay: idx * 0.1, duration: 0.5 }}
                    whileHover={{ y: -5, scale: 1.02 }}
                    className="group"
                  >
                    <Card className="h-full bg-gradient-to-br from-[#232b39]/90 to-[#101c11]/80 border-2 border-[#80FF00]/30 shadow-xl hover:shadow-2xl transition-all duration-300 overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-r from-[#80FF00]/10 to-cyan-400/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                      <CardHeader className="relative pb-4">
                        <div className="flex items-center justify-between mb-3">
                          <motion.div
                            animate={{ rotate: [0, 10, -10, 0] }}
                            transition={{ duration: 2, repeat: Infinity, delay: idx * 0.2 }}
                            className="w-12 h-12 bg-gradient-to-r from-[#80FF00] to-cyan-400 rounded-full flex items-center justify-center shadow-[0_0_16px_#80FF00]"
                          >
                            <GiftIcon className="h-6 w-6 text-white" />
                          </motion.div>
                          <Badge className="bg-gradient-to-r from-[#80FF00] to-cyan-400 text-black font-bold">
                            Available
                          </Badge>
                        </div>
                        <CardTitle className="text-xl font-extrabold text-[#80FF00] drop-shadow">
                          {gift.name}
                        </CardTitle>
                        <p className="text-cyan-200 text-sm">
                          {gift.description}
                        </p>
                      </CardHeader>
                      <CardContent className="relative">
                        {gift.message && (
                          <div className="mb-4 p-3 bg-[#232b39]/60 rounded-lg border-l-4 border-[#80FF00]">
                            <p className="text-sm text-cyan-200 italic">
                              "{gift.message}"
                            </p>
                          </div>
                        )}
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex gap-3">
                            {gift.cubes > 0 && (
                              <div className="flex items-center gap-1">
                                <CubeIcon size={16} />
                                <span className="text-sm font-semibold text-[#80FF00]">
                                  +{gift.cubes} Cubes
                                </span>
                              </div>
                            )}
                            {gift.xp > 0 && (
                              <div className="flex items-center gap-1">
                                <Zap className="w-4 h-4 text-yellow-400" />
                                <span className="text-sm font-semibold text-yellow-400">
                                  +{gift.xp} XP
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                        <Button
                          onClick={() => handleClaim(gift._id)}
                          disabled={claimingGifts.has(gift._id)}
                          className="w-full bg-gradient-to-r from-[#80FF00] to-cyan-400 hover:from-[#80FF00]/90 hover:to-cyan-400/90 text-black font-bold py-2 px-4 rounded-lg transition-all duration-300 shadow-[0_0_8px_#80FF00] hover:shadow-[0_0_12px_#80FF00] disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {claimingGifts.has(gift._id) ? (
                            <div className="flex items-center gap-2">
                              <motion.div
                                animate={{ rotate: 360 }}
                                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                              >
                                <GiftIcon className="h-4 w-4" />
                              </motion.div>
                              Claiming...
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <GiftIcon className="h-4 w-4" />
                              Claim Gift
                            </div>
                          )}
                        </Button>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))
              )}
              </div>
            )}
        </motion.div>
        {claimedGifts.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="max-w-4xl mx-auto"
          >
            <div className="text-center mb-8">
              <h2 className="text-3xl font-extrabold text-[#80FF00] mb-2 flex items-center justify-center gap-3 drop-shadow font-iceland">
                <Award className="h-8 w-8 text-cyan-400" />
                Gift History
                <Award className="h-8 w-8 text-cyan-400" />
              </h2>
              <p className="text-cyan-200">
                Your collection of claimed rewards and achievements
              </p>
            </div>
            <Card className="bg-gradient-to-br from-[#2C2C2C] to-[#1A1A1A] border border-cyber-green/30 shadow-xl">
              <CardContent className="p-6">
                <div className="grid gap-4">
                {claimedGifts.map((gift, idx) => (
                    <motion.div
                      key={gift._id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.1 }}
                      className="p-4 rounded-xl bg-gradient-to-br from-[#2C2C2C]/80 to-[#1A1A1A]/60 border border-cyber-green/20 hover:border-cyber-green/40 transition-all duration-300 shadow-lg"
                    >
                      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                        <div className="flex items-start gap-4">
                          <div className="w-12 h-12 bg-gradient-to-r from-cyber-green to-cyan-400 rounded-full flex items-center justify-center shadow-lg flex-shrink-0">
                            <GiftIcon className="h-6 w-6 text-black" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="text-lg font-bold text-cyber-green font-mono mb-1">{gift.name}</h3>
                            <p className="text-sm text-gray-300 mb-2 leading-relaxed">{gift.description}</p>
                            {gift.message && (
                              <div className="bg-[#1A1A1A]/60 border border-cyber-green/20 rounded-lg p-3 mt-2">
                                <p className="text-sm text-cyan-400 italic font-mono">
                                  "{gift.message}"
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col md:flex-row items-start md:items-center gap-3 md:gap-4">
                          <div className="flex gap-3">
                            {gift.cubes > 0 && (
                              <div className="flex items-center gap-2 bg-cyber-green/10 border border-cyber-green/30 rounded-lg px-3 py-1">
                                <CubeIcon size={18} />
                                <span className="text-sm font-bold text-cyber-green font-mono">
                                  +{gift.cubes}
                                </span>
                              </div>
                            )}
                            {gift.xp > 0 && (
                              <div className="flex items-center gap-2 bg-yellow-400/10 border border-yellow-400/30 rounded-lg px-3 py-1">
                                <Zap className="w-4 h-4 text-yellow-400" />
                                <span className="text-sm font-bold text-yellow-400 font-mono">
                                  +{gift.xp}
                                </span>
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-2 bg-green-500/10 border border-green-500/30 rounded-lg px-3 py-1">
                            <CheckCircle className="h-4 w-4 text-green-400" />
                            <span className="text-sm font-bold text-green-400 font-mono">Claimed</span>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
        <div className="flex justify-center mt-6 mb-10">
          <div className="flex items-center bg-gradient-to-br from-[#2C2C2C] to-[#1A1A1A] border border-cyber-green/50 rounded-2xl shadow-lg px-8 py-4 gap-6 w-fit min-w-[900px] max-w-full mx-auto relative">
            {/* Cubes */}
            <div className="flex items-center gap-3 pr-6">
              <CubeIcon size={36} />
              <div>
                <div className="text-2xl font-extrabold text-cyber-green flex items-center gap-1 font-mono">{user?.cubes || 0}</div>
                <div className="text-xs tracking-widest text-cyber-green/80 font-mono">CUBES</div>
                  </div>
                </div>
            <div className="h-10 w-px bg-gradient-to-b from-cyber-green/30 to-transparent mx-2" />
            {/* Unlocked */}
            <div className="flex items-center gap-3 pr-6">
              <CheckCircle className="w-8 h-8 text-cyan-400" />
              <div>
                <div className="text-2xl font-extrabold text-cyan-400 flex items-center gap-1 font-mono">0</div>
                <div className="text-xs tracking-widest text-cyan-200 font-mono">UNLOCKED</div>
                  </div>
                </div>
            <div className="h-10 w-px bg-gradient-to-b from-yellow-400/30 to-transparent mx-2" />
            {/* Total XP */}
            <div className="flex items-center gap-3 pr-6">
              <Zap className="w-8 h-8 text-yellow-400" />
              <div>
                <div className="text-2xl font-extrabold text-yellow-400 flex items-center gap-1 font-mono">6</div>
                <div className="text-xs tracking-widest text-yellow-200 font-mono">TOTAL XP</div>
                    </div>
                    </div>
            <div className="h-10 w-px bg-gradient-to-b from-orange-400/30 to-transparent mx-2" />
            {/* XP Obtained */}
            <div className="flex items-center gap-3 pr-6">
              <Shield className="w-8 h-8 text-orange-400" />
              <div>
                <div className="text-2xl font-extrabold text-orange-400 flex items-center gap-1 font-mono">0</div>
                <div className="text-xs tracking-widest text-orange-200 font-mono">XP OBTAINED</div>
              </div>
            </div>
            <div className="h-10 w-px bg-gradient-to-b from-purple-400/30 to-transparent mx-2" />
            {/* XP Details Button */}
            <button
              className="ml-4 px-6 py-2 rounded-lg bg-gradient-to-r from-[#6c4cff] to-[#a259ff] text-purple-100 font-mono font-bold flex items-center gap-2 shadow-[0_0_8px_#a259ff] border border-purple-400/30 hover:brightness-110 transition"
              onClick={() => setXpModalOpen(true)}
            >
              <BarChart3 className="w-5 h-5 mr-1" />
              XP Details
            </button>
          </div>
        </div>
      </div>

      {/* XP Details Modal */}
      <Dialog open={xpModalOpen} onOpenChange={setXpModalOpen}>
        <DialogContent className="bg-[#181f2a] border-2 border-purple-400 rounded-2xl shadow-2xl p-8 w-full max-w-md text-center">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-purple-300 mb-4 flex items-center justify-center gap-2">
              <BarChart3 className="w-6 h-6 text-purple-400" /> XP Details
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 mb-6">
            <div className="flex justify-between text-lg">
              <span className="text-yellow-400 font-bold">Total XP</span>
              <span className="text-yellow-200 font-mono">6</span>
            </div>
            <div className="flex justify-between text-lg">
              <span className="text-orange-400 font-bold">XP Obtained</span>
              <span className="text-orange-200 font-mono">0</span>
            </div>
            <div className="flex justify-between text-lg">
              <span className="text-cyan-400 font-bold">XP from Gifts</span>
              <span className="text-cyan-200 font-mono">0</span>
            </div>
            <div className="flex justify-between text-lg">
              <span className="text-green-400 font-bold">XP from Courses</span>
              <span className="text-green-200 font-mono">0</span>
            </div>
          </div>
          <DialogClose asChild>
            <button
              className="mt-4 px-6 py-2 rounded-lg bg-gradient-to-r from-purple-400 to-purple-600 text-white font-bold shadow hover:brightness-110 transition"
            >
              Close
            </button>
          </DialogClose>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Gifts; 