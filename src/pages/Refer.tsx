import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  UsersIcon as Users,
  GiftIcon as Gift,
  TrophyIcon as Trophy,
  ClipboardDocumentIcon as Copy,
  ShareIcon as Share2,
  StarIcon as Crown,
  BoltIcon as Zap,
  ArrowsPointingOutIcon as Target,
  TrophyIcon as Award,
  ArrowTrendingUpIcon as TrendingUp,
  EnvelopeIcon as Mail,
  ChatBubbleLeftRightIcon as MessageCircle,
  HashtagIcon as Twitter,
  UserGroupIcon as Facebook,
  CameraIcon as Instagram
} from '@heroicons/react/24/outline';
import { useToast } from '@/hooks/use-toast';
import { Progress } from '@/components/ui/progress';
import { CubeIcon } from '../components/CubesDisplay';
import QRCode from 'react-qr-code';
import { useAuth } from '../context/AuthContext';
import { formatReferralCode, generateReferralLink, getReferralCodeDisplay } from '../lib/referralCode';

const ReferFriend = () => {
  const { toast } = useToast();
  const [referralCode, setReferralCode] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [userStats, setUserStats] = useState({
    totalReferrals: 0,
    successfulReferrals: 0,
    cubesEarned: 0,
    currentRank: 0
  });
  const [tiers, setTiers] = useState<any[]>([]);
  const [referralStats, setReferralStats] = useState<any>({ totalReferrals: 0, successfulReferrals: 0 });
  const [loading, setLoading] = useState(true);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [recentReferrals, setRecentReferrals] = useState<any[]>([]);
  const [referralConfig, setReferralConfig] = useState({ cubesForNewUser: 0, cubesForReferrer: 0 });
  const qrRef = useRef<HTMLDivElement>(null);
  const { fetchWithAuth } = useAuth();

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetchWithAuth('/api/user/me').then(res => res.json()),
      fetchWithAuth('/api/user/referral-tiers').then(res => res.json()),
      fetchWithAuth('/api/user/referral-leaderboard').then(res => res.json()),
      fetchWithAuth('/api/user/recent-referrals').then(res => res.json()),
      fetchWithAuth('/api/user/referral-config').then(async res => {
        const data = await res.json();
        return data;
      })
    ]).then(([userData, tiersData, leaderboardData, recentReferralsData, configData]) => {
      setReferralCode(userData.referralCode || '');
      setReferralStats(userData.referralStats || {});
      setUserStats({
        totalReferrals: userData.referralStats?.totalReferrals || 0,
        successfulReferrals: userData.referralStats?.successfulReferrals || 0,
        cubesEarned: userData.referralStats?.cubesEarned || 0,
        currentRank: userData.referralStats?.currentRank || 0
      });
      setTiers(Array.isArray(tiersData) ? tiersData : []);
      setLeaderboard(Array.isArray(leaderboardData) ? leaderboardData : []);
      setRecentReferrals(Array.isArray(recentReferralsData.recentReferrals) ? recentReferralsData.recentReferrals : []);
      setReferralConfig(configData || { cubesForNewUser: 0, cubesForReferrer: 0 });
      // Show toast if cubes were awarded
      if (recentReferralsData.cubesAwarded && recentReferralsData.cubesAwarded > 0) {
        toast({
          title: 'Congratulations!',
          description: `You earned +${recentReferralsData.cubesAwarded} cubes for completing a referral tier!`,
          variant: 'default',
        });
      }
    }).finally(() => setLoading(false));
  }, []);

  // Find next reward tier
  const nextTier = tiers.find((tier: any) => (referralStats?.totalReferrals || 0) < tier.referralsRequired);
  const referralsToNext = nextTier ? nextTier.referralsRequired - (referralStats?.totalReferrals || 0) : 0;
  const progressToNext = nextTier ? Math.min((referralStats?.totalReferrals || 0) / nextTier.referralsRequired * 100, 100) : 100;

  const copyReferralCode = () => {
    const referralLink = generateReferralLink(referralCode);
    navigator.clipboard.writeText(referralLink);
    toast({
      title: "Referral Link Copied!",
      description: "Share this link with friends to earn cubes",
    });
  };

  const sendInvite = async () => {
    if (!emailInput) return;
    try {
      const res = await fetchWithAuth('/api/user/referrals/send-invites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emails: [emailInput] })
      });
      if (res.ok) {
        toast({ title: 'Invitation Sent!', description: `Invitation sent to ${emailInput}` });
        setEmailInput('');
      } else {
        const data = await res.json();
        toast({ title: 'Error', description: data.message || 'Failed to send invite', variant: 'destructive' });
      }
    } catch (err) {
      toast({ title: 'Error', description: 'Failed to send invite', variant: 'destructive' });
    }
  };

  const shareToSocial = (platform: string) => {
    const shareText = `Join me on Hacker0x1 Academy and learn cybersecurity! Use my referral code: ${formatReferralCode(referralCode)}`;
    const shareUrl = generateReferralLink(referralCode);
    let url = '';
    switch(platform) {
      case 'twitter':
        url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;
        break;
      case 'facebook':
        url = `https://facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;
        break;
      case 'instagram':
        url = `https://www.instagram.com/?url=${encodeURIComponent(shareUrl)}`;
        break;
    }
    if (url) window.open(url, '_blank');
  };

  const downloadQR = () => {
    const svg = qrRef.current?.querySelector('svg');
    if (!svg) return;
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svg);
    const svgBlob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new window.Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, 256, 256);
        ctx.drawImage(img, 0, 0, 256, 256);
        const pngUrl = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = pngUrl;
        a.download = 'referral-qr.png';
        a.click();
        URL.revokeObjectURL(url);
      }
    };
    img.src = url;
  };

  // Leaderboard sorted by referrals
  const sortedLeaderboard = Array.isArray(leaderboard)
    ? [...leaderboard].sort((a, b) => (b.referrals || 0) - (a.referrals || 0))
    : [];

  return (
    <div className="min-h-screen bg-background pt-20">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="text-4xl md:text-6xl font-bold mb-4 font-iceland">
            <span className="text-primary">REFER</span>{' '}
            <span className="text-secondary">FRIENDS</span>
          </h1>
          <p className="text-xl text-muted-foreground font-mono max-w-2xl mx-auto">
            Invite friends to join the academy and earn{' '}
            <span className="text-primary font-bold">CUBES</span> for every successful referral!
          </p>
      </motion.div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8 flex flex-col items-center justify-center"
      >
        <div className="bg-cyber-charcoal/80 border border-green-500 rounded-xl px-6 py-4 flex flex-col md:flex-row items-center gap-4 text-lg font-mono text-green-300 shadow-lg">
          <span className="flex items-center gap-2"><CubeIcon size={20} /> You earn: <span className="font-bold text-green-400">+{referralConfig.cubesForReferrer} cubes</span></span>
          <span className="hidden md:inline-block text-green-500 mx-2">|</span>
          <span className="flex items-center gap-2"><CubeIcon size={20} /> Your friend earns: <span className="font-bold text-green-400">+{referralConfig.cubesForNewUser} cubes</span></span>
        </div>
      </motion.div>

        {/* Stats Overview */}
                <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8"
        >
          <Card className="glass-card border-primary/20 text-center">
            <CardContent className="pt-6">
              <Users className="h-8 w-8 text-primary mx-auto mb-2" />
              <div className="text-2xl font-bold text-primary">{userStats.totalReferrals}</div>
              <div className="text-sm text-muted-foreground font-mono">Total Invites</div>
            </CardContent>
          </Card>

          <Card className="glass-card border-secondary/20 text-center">
            <CardContent className="pt-6">
              <Target className="h-8 w-8 text-secondary mx-auto mb-2" />
              <div className="text-2xl font-bold text-secondary">{userStats.successfulReferrals}</div>
              <div className="text-sm text-muted-foreground font-mono">Successful</div>
            </CardContent>
          </Card>

          <Card className="glass-card border-yellow-500/20 text-center">
            <CardContent className="pt-6">
              <span className="flex justify-center mb-2"><CubeIcon size={32} /></span>
              <div className="text-2xl font-bold text-yellow-500">{userStats.cubesEarned}</div>
              <div className="text-sm text-muted-foreground font-mono">Cubes Earned</div>
                    </CardContent>
                  </Card>

          <Card className="glass-card border-purple-500/20 text-center">
            <CardContent className="pt-6">
              <Crown className="h-8 w-8 text-purple-500 mx-auto mb-2" />
              <div className="text-2xl font-bold text-purple-500">#{userStats.currentRank}</div>
              <div className="text-sm text-muted-foreground font-mono">Global Rank</div>
                    </CardContent>
                  </Card>
                </motion.div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Referral Section */}
          <div className="lg:col-span-2 space-y-8">
            {/* Referral Code Section */}
                <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <Card className="glass-card border-primary/20">
                    <CardHeader>
                  <CardTitle className="text-primary flex items-center gap-2">
                    <Gift className="h-6 w-6" />
                    Your Referral Code
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                  <div className="flex gap-4">
                    <Input
                      value={generateReferralLink(referralCode)}
                      readOnly
                      className="font-mono text-sm bg-black/50 border-primary/30"
                    />
                    <Button onClick={copyReferralCode} className="shrink-0">
                      <Copy className="h-4 w-4 mr-2" />
                      Copy Link
                    </Button>
                  </div>
                  {/* Show referral code as plain text with copy button */}
                  <div className="flex gap-2 items-center mt-2">
                    {(() => {
                      const display = getReferralCodeDisplay(referralCode);
                      return (
                        <>
                          <span className={display.className}>{display.displayText}</span>
                          <Button size="sm" variant="outline" onClick={() => {
                            navigator.clipboard.writeText(referralCode);
                            toast({ title: 'Referral Code Copied!', description: 'Code copied to clipboard.' });
                          }}>
                            <Copy className="h-4 w-4 mr-1" />
                            Copy Code
                          </Button>
                        </>
                      );
                    })()}
                  </div>
                  {/* QR code and download button */}
                  <div className="flex flex-col items-center gap-2" ref={qrRef}>
                    <QRCode value={generateReferralLink(referralCode)} size={128} bgColor="#fff" fgColor="#101c11" />
                    <Button size="sm" variant="outline" onClick={downloadQR} className="mt-1">Download QR</Button>
                    </div>
                  {/* Social Share Buttons */}
                  <div className="flex gap-4 flex-wrap">
                    <Button 
                      variant="outline" 
                      onClick={() => shareToSocial('twitter')}
                      className="border-blue-500/50 text-blue-400 hover:bg-blue-500/20"
                    >
                      <Twitter className="h-4 w-4 mr-2" />
                      Twitter
                    </Button>
                      <Button
                      variant="outline"
                      onClick={() => shareToSocial('facebook')}
                      className="border-blue-600/50 text-blue-300 hover:bg-blue-600/20"
                      >
                      <Facebook className="h-4 w-4 mr-2" />
                      Facebook
                      </Button>
                      <Button
                        variant="outline"
                      onClick={() => shareToSocial('instagram')}
                      className="border-pink-500/50 text-pink-400 hover:bg-pink-500/20 flex items-center"
                      >
                      {/* Instagram SVG glyph */}
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="mr-2"><rect width="24" height="24" rx="6" fill="currentColor"/><path d="M12 7.2A4.8 4.8 0 1 0 12 16.8A4.8 4.8 0 1 0 12 7.2Z" stroke="#fff" strokeWidth="1.5"/><circle cx="17.5" cy="6.5" r="1.5" fill="#fff"/></svg>
                      Instagram
                      </Button>
                      <Button
                        variant="outline"
                      className="border-green-500/50 text-green-400 hover:bg-green-500/20"
                      >
                      <MessageCircle className="h-4 w-4 mr-2" />
                      WhatsApp
                      </Button>
                  </div>
                  </CardContent>
                </Card>
              </motion.div>

            {/* Direct Invite */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <Card className="glass-card border-secondary/20">
                <CardHeader>
                  <CardTitle className="text-secondary flex items-center gap-2">
                    <Mail className="h-6 w-6" />
                    Send Direct Invitation
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex gap-4">
                    <Input
                      placeholder="friend@email.com"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      className="bg-black/50 border-secondary/30"
                      onKeyDown={e => { if (e.key === 'Enter') sendInvite(); }}
                    />
                    <Button onClick={sendInvite} variant="secondary">
                      <Share2 className="h-4 w-4 mr-2" />
                      Send Invite
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Reward Tiers */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <Card className="glass-card border-primary/20">
                <CardHeader>
                  <CardTitle className="text-primary">Reward Tiers</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {tiers.map((tier, index) => {
                      const unlocked = (referralStats?.totalReferrals || 0) >= tier.referralsRequired;
                      const progress = Math.min((referralStats?.totalReferrals || 0) / tier.referralsRequired * 100, 100);
                      return (
                      <motion.div 
                          key={tier._id || tier.name} 
                          className={`bg-cyber-charcoal/80 rounded-xl p-6 border border-gray-700 ${unlocked ? 'border-green-400' : ''}`}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: index * 0.1 }}
                      >
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-4">
                              <span className="text-3xl">🏆</span>
                            <div>
                                <h3 className="text-xl font-bold text-green-300 font-mono">{tier.name}</h3>
                                <p className="text-sm text-gray-400 font-mono">{tier.referralsRequired} referrals required</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-xl font-bold text-green-400 font-mono flex items-center gap-1">
                                <CubeIcon size={20} /> +{tier.cubesReward} cubes
                          </div>
                              {unlocked && (
                              <Badge className="bg-green-600 text-white font-mono">Unlocked</Badge>
                            )}
                          </div>
                        </div>
                        <div className="mb-3">
                          <div className="flex justify-between text-sm text-gray-400 mb-2 font-mono">
                            <span>Progress</span>
                              <span>{Math.min(referralStats?.totalReferrals || 0, tier.referralsRequired)} / {tier.referralsRequired}</span>
                            </div>
                            <Progress value={progress} className="h-3 bg-gray-700" />
                          </div>
                          {unlocked && (
                          <div className="text-sm text-green-400 font-mono">
                              ✅ {tier.name} tier unlocked! You earned {tier.cubesReward} bonus cubes.
                          </div>
                        )}
                      </motion.div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Recent Referrals */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
            >
              <Card className="glass-card border-primary/20">
                <CardHeader>
                  <CardTitle className="text-primary">Recent Referrals</CardTitle>
                </CardHeader>
                <CardContent>
                  <div>
                    {recentReferrals.length === 0 ? (
                      <div className="text-muted-foreground text-sm font-mono py-4">No recent referrals found.</div>
                    ) : (
                      recentReferrals.map((referral, index) => (
                        <div key={index} className="flex items-center justify-between p-3 bg-card/50 rounded-lg">
                          <div>
                            <p className="font-mono text-sm">{referral.name}</p>
                            <p className="text-xs text-muted-foreground">{referral.date}</p>
                          </div>
                          <div className="text-right">
                            <Badge 
                              variant={referral.status === 'completed' ? 'default' : 'secondary'}
                              className="mb-1"
                            >
                              {referral.status}
                            </Badge>
                            {referral.cubes > 0 && (
                              <p className="text-sm text-primary font-mono">+{referral.cubes} cubes</p>
                            )}
                      </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
      </div>

          {/* Sidebar */}
          <div className="space-y-8">
            {/* Leaderboard */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
            >
              <Card className="glass-card border-primary/20">
                <CardHeader>
                  <CardTitle className="text-primary flex items-center gap-2">
                    <TrendingUp className="h-6 w-6" />
                    Leaderboard
                  </CardTitle>
                </CardHeader>
                <CardContent>
            <div className="space-y-3">
                    {sortedLeaderboard.map((user, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between py-2 border-b border-muted-foreground/10 last:border-b-0"
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                            index === 0 ? 'bg-yellow-400 text-black' :
                            index === 1 ? 'bg-gray-300 text-black' :
                            index === 2 ? 'bg-amber-600 text-white' :
                            'bg-muted text-muted-foreground'
                          }`}>
                            {index + 1}
                          </div>
                          <span className="font-bold text-lg">{user.name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground font-mono">Referrals:</span>
                          <span className="flex items-center gap-1 px-2 py-1 rounded-full  text-green-300 font-mono text-xs">
                            <Users className="w-4 h-4" />
                            {user.referralCount}
                          </span>
                          <span className="text-xs text-muted-foreground font-mono ml-2">Cubes:</span>
                          <span className="flex items-center gap-1 px-2 py-1 rounded-full  text-yellow-300 font-mono text-xs">
                            <CubeIcon size={16} />
                            {user.cubes}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Progress to Next Tier */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
            >
              <Card className="glass-card border-secondary/20">
                <CardHeader>
                  <CardTitle className="text-secondary">Next Reward</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {nextTier ? (
                    <div className="text-center">
                      <div className="text-3xl mb-2">🏆</div>
                      <h4 className="font-mono font-bold">{nextTier.name}</h4>
                      <p className="text-sm text-muted-foreground">
                        {referralsToNext} more referrals needed
                      </p>
                    </div>
                  ) : (
                    <div className="text-center">
                      <div className="text-3xl mb-2">🎉</div>
                      <h4 className="font-mono font-bold">All tiers unlocked!</h4>
                      <p className="text-sm text-muted-foreground">You have reached the highest tier.</p>
                    </div>
                  )}
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Progress</span>
                      <span>{referralStats?.totalReferrals || 0}/{nextTier ? nextTier.referralsRequired : referralStats?.totalReferrals || 0}</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div
                        className="bg-gradient-to-r from-secondary to-primary h-2 rounded-full transition-all duration-500"
                        style={{ width: `${progressToNext}%` }}
                      ></div>
                    </div>
                  </div>
                  {nextTier && (
                    <div className="text-center pt-2 flex items-center justify-center gap-2">
                      <CubeIcon size={20} />
                      <span className="text-lg font-bold text-primary">+{nextTier.cubesReward} cubes</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>

            {/* Referral Tips */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 }}
            >
              <Card className="glass-card border-primary/20">
                <CardHeader>
                  <CardTitle className="text-primary">Pro Tips</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3 text-sm">
                    <div className="flex gap-2">
                      <span>💡</span>
                      <p>Share your referral link on social media for maximum reach</p>
                    </div>
                    <div className="flex gap-2">
                      <span>🎯</span>
                      <p>Target friends interested in cybersecurity and tech</p>
                    </div>
                    <div className="flex gap-2">
                      <span>⚡</span>
                      <p>Earn bonus cubes during special referral events</p>
                    </div>
                    <div className="flex gap-2">
                      <span>🏆</span>
                      <p>Climb the leaderboard to unlock exclusive rewards</p>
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

export default ReferFriend; 