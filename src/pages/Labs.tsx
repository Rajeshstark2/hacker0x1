import { useState, useEffect } from 'react';
import {
  CommandLineIcon as Terminal,
  PlayIcon as Play,
  ArrowPathIcon as RotateCcw,
  ExclamationTriangleIcon as AlertTriangle,
  InformationCircleIcon as Info,
  BoltIcon as Zap
} from '@heroicons/react/24/outline';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';

const Labs = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (!user) {
      navigate('/login');
    }
  }, [user, navigate]);
  const [activeTerminal, setActiveTerminal] = useState<number | null>(null);
  const [terminalOutput, setTerminalOutput] = useState<string[]>([]);
  const [showInstructions, setShowInstructions] = useState<number | null>(null);

  const labs = [
    {
      id: 1,
      title: 'SQL Injection Playground',
      description: 'Practice SQL injection attacks in a safe environment',
      difficulty: 'Beginner',
      xp: 300,
      estimatedTime: '30 min',
      category: 'Web Security',
      status: 'active',
      dangerLevel: 'low'
    },
    {
      id: 2,
      title: 'Malware Sandbox',
      description: 'Analyze malicious software in an isolated environment',
      difficulty: 'Advanced',
      xp: 800,
      estimatedTime: '2 hours',
      category: 'Malware Analysis',
      status: 'locked',
      dangerLevel: 'high'
    },
    {
      id: 3,
      title: 'XSS Exploitation Lab',
      description: 'Learn cross-site scripting attack vectors',
      difficulty: 'Intermediate',
      xp: 500,
      estimatedTime: '45 min',
      category: 'Web Security',
      status: 'active',
      dangerLevel: 'medium'
    },
    {
      id: 4,
      title: 'Network Penetration Suite',
      description: 'Practice network scanning and exploitation',
      difficulty: 'Expert',
      xp: 1000,
      estimatedTime: '3 hours',
      category: 'Network Security',
      status: 'active',
      dangerLevel: 'high'
    }
  ];

  const launchLab = (labId: number) => {
    setActiveTerminal(labId);
    setTerminalOutput([
      '$ Initializing lab environment...',
      '$ Loading vulnerable application...',
      '$ Setting up network isolation...',
      '$ Lab environment ready!',
      '$ Type "help" for available commands'
    ]);
  };

  const resetLab = (labId: number) => {
    setTerminalOutput([
      '$ Resetting lab environment...',
      '$ Clearing previous data...',
      '$ Reloading fresh instance...',
      '$ Lab reset complete!'
    ]);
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

  const getDangerColor = (level: string) => {
    switch (level) {
      case 'low': return 'border-green-500/50 bg-green-500/10';
      case 'medium': return 'border-yellow-500/50 bg-yellow-500/10';
      case 'high': return 'border-red-500/50 bg-red-500/10';
      default: return 'border-primary/50 bg-primary/10';
    }
  };

  return (
    <div className="relative min-h-screen bg-background pt-20">
      {/* Coming Soon Overlay */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.7, ease: 'easeOut' }}
        className="fixed left-0 right-0 bottom-0 top-[64px] z-40 flex items-center justify-center backdrop-blur-md bg-black/60 px-2"
      >
        <motion.div
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.7, ease: 'easeOut' }}
          className="text-center w-full max-w-md mx-auto"
        >
          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold text-white drop-shadow-lg mb-3 sm:mb-4 leading-tight section-header">Coming Soon</h1>
          <p className="text-base sm:text-lg md:text-xl text-muted-foreground font-mono">Labs will be available soon. Stay tuned!</p>
        </motion.div>
      </motion.div>
      {/* Labs Content (blurred by overlay) */}
      <div className="container mx-auto px-4 py-8 pointer-events-none select-none opacity-60">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="text-4xl md:text-6xl font-bold mb-4 section-header">
            Hacking Labs
          </h1>
          <p className="text-xl text-muted-foreground font-mono">
            Practice in real-world vulnerable environments
          </p>
        </motion.div>
        {/* Warning Banner */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4 mb-8"
        >
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-6 w-6 text-yellow-500" />
            <div>
              <h3 className="font-bold text-yellow-500">Security Notice</h3>
              <p className="text-sm text-muted-foreground font-mono">
                All labs run in isolated sandboxes. Do not use real credentials or sensitive data.
              </p>
            </div>
          </div>
        </motion.div>
        {/* Labs Grid */}
        <div className="grid lg:grid-cols-2 gap-6 mb-8">
          {labs.map((lab, index) => (
            <motion.div
              key={lab.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="group"
            >
              <Card className={`glass-card border-primary/20 hover:border-primary/60 transition-all duration-500 ${getDangerColor(lab.dangerLevel)}`}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-xl group-hover:text-primary transition-colors">
                        {lab.title}
                      </CardTitle>
                      <p className="text-muted-foreground mt-2">{lab.description}</p>
                    </div>
                    <div className="text-right">
                      <span className={`text-sm font-mono ${getDifficultyColor(lab.difficulty)}`}>
                        {lab.difficulty}
                      </span>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Lab Info */}
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div className="text-center">
                      <Zap className="h-4 w-4 text-yellow-500 mx-auto mb-1" />
                      <p className="font-mono">{lab.xp} XP</p>
                    </div>
                    <div className="text-center">
                      <Terminal className="h-4 w-4 text-primary mx-auto mb-1" />
                      <p className="font-mono">{lab.estimatedTime}</p>
                    </div>
                    <div className="text-center">
                      <Info className="h-4 w-4 text-secondary mx-auto mb-1" />
                      <p className="font-mono">{lab.category}</p>
                    </div>
                  </div>
                  {/* Action Buttons */}
                  <div className="flex gap-2">
                    <Button 
                      className="flex-1 font-mono"
                      onClick={() => launchLab(lab.id)}
                      disabled={lab.status === 'locked'}
                    >
                      <Play className="h-4 w-4 mr-2" />
                      {lab.status === 'locked' ? 'Locked' : 'Launch Lab'}
                    </Button>
                    <Button 
                      variant="outline" 
                      size="icon"
                      onClick={() => setShowInstructions(showInstructions === lab.id ? null : lab.id)}
                    >
                      <Info className="h-4 w-4" />
                    </Button>
                    {activeTerminal === lab.id && (
                      <Button 
                        variant="outline" 
                        size="icon"
                        onClick={() => resetLab(lab.id)}
                      >
                        <RotateCcw className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                  {/* Instructions */}
                  {showInstructions === lab.id && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="bg-card/50 border border-primary/20 rounded-lg p-4 font-mono text-sm"
                    >
                      <h4 className="text-primary font-bold mb-2">Lab Instructions:</h4>
                      <ul className="space-y-1 text-muted-foreground">
                        <li>• Connect to the vulnerable application</li>
                        <li>• Identify potential attack vectors</li>
                        <li>• Execute the exploit safely</li>
                        <li>• Document your findings</li>
                      </ul>
                    </motion.div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
        {/* Terminal Interface */}
        {activeTerminal && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card terminal-border rounded-lg p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 rounded-full bg-destructive"></div>
                <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                <div className="w-3 h-3 rounded-full bg-primary"></div>
                <span className="text-sm text-muted-foreground font-mono ml-4">
                  Lab Terminal - {labs.find(l => l.id === activeTerminal)?.title}
                </span>
              </div>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setActiveTerminal(null)}
              >
                Close
              </Button>
            </div>
            <div className="bg-black/80 rounded p-4 font-mono text-sm min-h-[300px]">
              {terminalOutput.map((line, index) => (
                <div key={index} className="text-primary mb-1">
                  {line}
                </div>
              ))}
              <div className="flex items-center text-primary">
                <span>$ </span>
                <input 
                  type="text" 
                  className="bg-transparent border-none outline-none flex-1 text-primary"
                  placeholder="Enter command..."
                />
                <span className="animate-pulse">|</span>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default Labs;
