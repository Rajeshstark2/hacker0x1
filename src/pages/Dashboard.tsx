import { useState, useEffect } from 'react';
import {
  UserIcon as User,
  TrophyIcon as Award,
  BoltIcon as Zap,
  ClockIcon as Clock,
  ArrowTrendingUpIcon as TrendingUp,
  ArrowDownTrayIcon as Download,
  CogIcon as Settings
} from '@heroicons/react/24/outline';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import UserProfile from './UserProfile';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [selectedAvatar, setSelectedAvatar] = useState(1);

  const userStats = {
    xp: 3250,
    level: 15,
    coursesCompleted: 8,
    labsCompleted: 23,
    certificates: 5,
    streak: 12,
    rank: 42
  };

  const recentActivity = [
    { type: 'course', title: 'Completed SQL Injection Mastery', date: '2 hours ago', xp: 500 },
    { type: 'lab', title: 'Finished XSS Lab Challenge', date: '1 day ago', xp: 200 },
    { type: 'certificate', title: 'Earned Web Security Expert Badge', date: '3 days ago', xp: 1000 },
    { type: 'lab', title: 'Completed Malware Analysis Lab', date: '5 days ago', xp: 300 }
  ];

  const recommendations = [
    { title: 'Advanced Buffer Overflow', difficulty: 'Expert', xp: 1500, estimatedTime: '4 hours' },
    { title: 'Crypto Analysis Fundamentals', difficulty: 'Intermediate', xp: 800, estimatedTime: '2 hours' },
    { title: 'Social Engineering Tactics', difficulty: 'Beginner', xp: 400, estimatedTime: '1 hour' }
  ];

  const badges = [
    { id: 1, name: 'First Steps', description: 'Complete your first course', earned: true },
    { id: 2, name: 'Lab Rat', description: 'Complete 10 labs', earned: true },
    { id: 3, name: 'Web Warrior', description: 'Master web security', earned: true },
    { id: 4, name: 'Malware Hunter', description: 'Analyze 5 malware samples', earned: false },
    { id: 5, name: 'Network Ninja', description: 'Complete network security track', earned: false },
    { id: 6, name: 'Crypto King', description: 'Master cryptography', earned: false }
  ];

  const avatars = [
    { id: 1, name: 'Cyber Ghost', image: '👻' },
    { id: 2, name: 'Digital Ninja', image: '🥷' },
    { id: 3, name: 'Code Hacker', image: '👾' },
    { id: 4, name: 'Security Bot', image: '🤖' }
  ];

  useEffect(() => {
    if (!user) {
      navigate('/login');
    } else if (user.role !== 'admin' && user.role !== 'student') {
      navigate('/');
    }
  }, [user, navigate]);

  return (
    <div className="min-h-screen bg-background pt-20 section-transition scroll-mt-24 md:scroll-mt-28">
      <div className="container mx-auto px-4 py-8">
        <UserProfile />
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
        >
          <div>
            <h1 className="text-3xl md:text-5xl font-bold mb-2 font-identity-primary">
              Welcome back, <span className="text-primary">CyberHacker</span>
            </h1>
            <p className="text-muted-foreground font-mono">
              Track your progress and continue your cybersecurity journey
            </p>
          </div>
          {/* Role Badge */}
          {user?.role && (
            <span
              className={`inline-block px-4 py-1 rounded-full font-mono text-xs font-bold shadow border-2
                ${user.role === 'admin' ? 'bg-green-900/80 border-green-400 text-green-300' : 'bg-blue-900/80 border-blue-400 text-blue-300'}`}
            >
              {user.role === 'admin' ? 'ADMIN' : 'STUDENT'}
            </span>
          )}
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
              <Zap className="h-8 w-8 text-yellow-500 mx-auto mb-2" />
              <div className="text-2xl font-bold text-primary">{userStats.xp.toLocaleString()}</div>
              <div className="text-sm text-muted-foreground font-mono">Total XP</div>
            </CardContent>
          </Card>

          <Card className="glass-card border-primary/20 text-center">
            <CardContent className="pt-6">
              <TrendingUp className="h-8 w-8 text-green-500 mx-auto mb-2" />
              <div className="text-2xl font-bold text-primary">{userStats.level}</div>
              <div className="text-sm text-muted-foreground font-mono">Level</div>
            </CardContent>
          </Card>

          <Card className="glass-card border-primary/20 text-center">
            <CardContent className="pt-6">
              <Award className="h-8 w-8 text-purple-500 mx-auto mb-2" />
              <div className="text-2xl font-bold text-primary">{userStats.certificates}</div>
              <div className="text-sm text-muted-foreground font-mono">Certificates</div>
            </CardContent>
          </Card>

          <Card className="glass-card border-primary/20 text-center">
            <CardContent className="pt-6">
              <Clock className="h-8 w-8 text-blue-500 mx-auto mb-2" />
              <div className="text-2xl font-bold text-primary">{userStats.streak}</div>
              <div className="text-sm text-muted-foreground font-mono">Day Streak</div>
            </CardContent>
          </Card>
        </motion.div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Progress Overview */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <Card className="glass-card border-primary/20">
                <CardHeader>
                  <CardTitle className="text-primary section-header">Learning Progress</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* XP Progress */}
                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="font-mono">Level {userStats.level}</span>
                      <span className="font-mono">{userStats.xp}/4000 XP</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-3">
                      <div 
                        className="bg-gradient-to-r from-primary to-secondary h-3 rounded-full transition-all duration-500"
                        style={{ width: `${(userStats.xp % 1000) / 10}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* Course Stats */}
                  <div className="grid md:grid-cols-3 gap-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-primary">{userStats.coursesCompleted}</div>
                      <div className="text-sm text-muted-foreground">Courses Completed</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-secondary">{userStats.labsCompleted}</div>
                      <div className="text-sm text-muted-foreground">Labs Completed</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-yellow-500">#{userStats.rank}</div>
                      <div className="text-sm text-muted-foreground">Global Rank</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Recent Activity */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <Card className="glass-card border-primary/20">
                <CardHeader>
                  <CardTitle className="text-primary">Recent Activity</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {recentActivity.map((activity, index) => (
                      <div key={index} className="flex items-center gap-4 p-3 bg-card/50 rounded-lg">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          activity.type === 'course' ? 'bg-primary/20' :
                          activity.type === 'lab' ? 'bg-secondary/20' : 'bg-yellow-500/20'
                        }`}>
                          {activity.type === 'course' && <User className="h-5 w-5 text-primary" />}
                          {activity.type === 'lab' && <Zap className="h-5 w-5 text-secondary" />}
                          {activity.type === 'certificate' && <Award className="h-5 w-5 text-yellow-500" />}
                        </div>
                        <div className="flex-1">
                          <p className="font-mono text-sm">{activity.title}</p>
                          <p className="text-xs text-muted-foreground">{activity.date}</p>
                        </div>
                        <div className="text-right">
                          <span className="text-primary font-mono">+{activity.xp} XP</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* AI Recommendations */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <Card className="glass-card border-primary/20">
                <CardHeader>
                  <CardTitle className="text-primary">🧠 AI Recommended for You</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {recommendations.map((rec, index) => (
                      <div key={index} className="flex items-center justify-between p-4 bg-card/50 rounded-lg">
                        <div>
                          <h4 className="font-mono font-bold">{rec.title}</h4>
                          <div className="flex gap-4 text-sm text-muted-foreground mt-1">
                            <span>Difficulty: {rec.difficulty}</span>
                            <span>Time: {rec.estimatedTime}</span>
                            <span className="text-primary">+{rec.xp} XP</span>
                          </div>
                        </div>
                        <Button size="sm" className="font-mono">
                          Start
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>

          {/* Sidebar */}
          <div className="space-y-8">
            {/* Avatar Customization */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
            >
              <Card className="glass-card border-primary/20">
                <CardHeader>
                  <CardTitle className="text-primary">Your Avatar</CardTitle>
                </CardHeader>
                <CardContent className="text-center space-y-4">
                  <div className="text-6xl">
                    {avatars.find(a => a.id === selectedAvatar)?.image}
                  </div>
                  <p className="font-mono">{avatars.find(a => a.id === selectedAvatar)?.name}</p>
                  
                  <div className="grid grid-cols-2 gap-2">
                    {avatars.map((avatar) => (
                      <button
                        key={avatar.id}
                        onClick={() => setSelectedAvatar(avatar.id)}
                        className={`p-3 rounded-lg border transition-all ${
                          selectedAvatar === avatar.id 
                            ? 'border-primary bg-primary/20' 
                            : 'border-primary/30 hover:border-primary/60'
                        }`}
                      >
                        <div className="text-2xl">{avatar.image}</div>
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Badges */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
            >
              <Card className="glass-card border-primary/20">
                <CardHeader>
                  <CardTitle className="text-primary">Achievement Badges</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-3">
                    {badges.map((badge) => (
                      <div 
                        key={badge.id}
                        className={`p-3 rounded-lg border text-center transition-all ${
                          badge.earned 
                            ? 'border-yellow-500/50 bg-yellow-500/10' 
                            : 'border-muted bg-muted/10 opacity-50'
                        }`}
                      >
                        <Award className={`h-6 w-6 mx-auto mb-1 ${
                          badge.earned ? 'text-yellow-500' : 'text-muted-foreground'
                        }`} />
                        <p className="text-xs font-mono">{badge.name}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Quick Actions */}
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 }}
            >
              <Card className="glass-card border-primary/20">
                <CardHeader>
                  <CardTitle className="text-primary">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button className="w-full font-mono">
                    <Download className="h-4 w-4 mr-2" />
                    Export Progress
                  </Button>
                  <Button variant="outline" className="w-full font-mono">
                    <Settings className="h-4 w-4 mr-2" />
                    Account Settings
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
