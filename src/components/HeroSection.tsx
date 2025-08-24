import { useState, useEffect, useRef } from 'react';
import { Terminal, Play, Shield, Zap } from 'lucide-react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

const HeroSection = () => {
  const [typedText, setTypedText] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [stats, setStats] = useState({
    activeHackers: 10000,
    labEnvironments: 500,
    ctfChallenges: 1200,
    heroSuccessRate: 94
  });
  const containerRef = useRef<HTMLDivElement>(null);
  
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"]
  });
  
  const opacity = useTransform(scrollYProgress, [0, 0.5], [1, 0]);
  const scale = useTransform(scrollYProgress, [0, 0.5], [1, 0.9]);
  const y = useTransform(scrollYProgress, [0, 0.5], [0, 100]);
  
  const phrases = [
    'Learn to Break, Master to Defend',
    'Elite Cybersecurity Training',
    'Real-World Hacking Labs',
    'Become an Ethical Hacker'
  ];

  useEffect(() => {
    const currentPhrase = phrases[currentIndex];

    if (typedText.length < currentPhrase.length) {
      const timeout = setTimeout(() => {
        setTypedText(currentPhrase.slice(0, typedText.length + 1));
      }, 100);
      return () => clearTimeout(timeout);
    } else {
      const timeout = setTimeout(() => {
        setTypedText('');
        setCurrentIndex((prev) => (prev + 1) % phrases.length);
      }, 2000);
      return () => clearTimeout(timeout);
    }
  }, [typedText, currentIndex]);

  useEffect(() => {
    // Fetch homepage statistics
    const fetchStats = async () => {
      try {
        const response = await fetch('/api/homepage-stats');
        if (response.ok) {
          const data = await response.json();
          setStats({
            activeHackers: data.activeHackers,
            labEnvironments: data.labEnvironments,
            ctfChallenges: data.ctfChallenges,
            heroSuccessRate: data.heroSuccessRate
          });
        }
      } catch (error) {
        console.error('Error fetching homepage stats:', error);
        // Keep default values if fetch fails
      }
    };

    fetchStats();
  }, []);

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden matrix-bg" ref={containerRef}>
      {/* Animated Grid Background */}
      <div className="absolute inset-0 animate-grid opacity-40"></div>

      {/* Floating Particles */}
      <div className="absolute top-1/4 left-1/4 w-2 h-2 bg-primary rounded-full animate-pulse opacity-50 floating" style={{ animationDelay: '0.5s' }}></div>
      <div className="absolute top-3/4 left-1/5 w-3 h-3 bg-secondary rounded-full animate-pulse opacity-40 floating" style={{ animationDelay: '1.5s' }}></div>
      <div className="absolute top-1/3 right-1/4 w-4 h-4 bg-primary rounded-full animate-pulse opacity-30 floating" style={{ animationDelay: '2.5s' }}></div>
      <div className="absolute bottom-1/4 right-1/5 w-2 h-2 bg-secondary rounded-full animate-pulse opacity-60 floating" style={{ animationDelay: '3.5s' }}></div>

      <motion.div
        className="container mx-auto px-4 py-12 sm:py-20 relative z-10"
        style={{ opacity, scale, y }}
      >
        <div className="text-center max-w-4xl mx-auto">
          {/* Terminal Header - Mobile Optimized */}
          <motion.div
            initial={{ y: -50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="inline-block mb-6 sm:mb-8"
          >
            <div className="bg-[#2A2E33]/80 backdrop-blur-sm border border-cyber-green/30 rounded-lg p-3 sm:p-4 max-w-xs sm:max-w-md mx-auto">
              <div className="flex items-center space-x-2 mb-2">
                <div className="w-2 h-2 sm:w-3 sm:h-3 rounded-full bg-destructive"></div>
                <div className="w-2 h-2 sm:w-3 sm:h-3 rounded-full bg-yellow-500"></div>
                <div className="w-2 h-2 sm:w-3 sm:h-3 rounded-full bg-cyber-green"></div>
                <span className="text-xs text-gray-400 font-mono ml-2 hidden sm:inline">Hacker0x1@academy:~$</span>
              </div>
              <div className="text-left font-mono text-xs sm:text-sm">
                <span className="text-cyber-green">$</span>
                <span className="text-gray-200 ml-2">cd /hack-the-world</span>
              </div>
            </div>
          </motion.div>

          {/* Main Title - Mobile Optimized */}
          <motion.h1
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="text-3xl sm:text-4xl md:text-7xl font-bold mb-4 sm:mb-6 font-identity-primary"
          >
            <span className="text-white drop-shadow-[0_0_8px_rgba(148,252,19,0.8)]">
              Hacker0x1 Academy
            </span>
          </motion.h1>

          {/* Typed Subtitle - Mobile Optimized */}
          <div className="h-12 sm:h-16 flex items-center justify-center mb-6 sm:mb-8">
            <p className="text-lg sm:text-xl md:text-2xl text-cyber-green font-mono px-4">
              {typedText}
              <span className="animate-pulse">|</span>
            </p>
          </div>

          {/* Description - Mobile Optimized */}
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.6 }}
            className="text-base sm:text-lg md:text-xl text-gray-400 mb-8 sm:mb-12 max-w-2xl mx-auto leading-relaxed px-4"
          >
            Master cybersecurity through hands-on labs, real-world CTF challenges,
            and AI-powered personalized learning. From zero to elite hacker.
          </motion.p>

          {/* CTA Buttons - Mobile Optimized */}
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center mb-12 sm:mb-16 px-4">
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="w-full sm:w-auto"
            >
              <Link to="/courses">
                <Button className="w-full sm:w-auto group relative px-6 sm:px-8 py-3 sm:py-4 bg-cyber-green text-black rounded-lg hover:bg-cyber-green/80 transition-all duration-300 font-mono flex items-center justify-center space-x-2">
                  <Play className="h-4 w-4 sm:h-5 sm:w-5" />
                  <span>Start Learning</span>
                </Button>
              </Link>
            </motion.div>

            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="w-full sm:w-auto"
            >
              <Link to="/labs">
                <Button variant="outline" className="w-full sm:w-auto px-6 sm:px-8 py-3 sm:py-4 border-2 border-cyber-green text-cyber-green rounded-lg hover:bg-cyber-green hover:text-black transition-all duration-300 font-mono flex items-center justify-center space-x-2">
                  <Terminal className="h-4 w-4 sm:h-5 sm:w-5" />
                  <span>Try Free Labs</span>
                </Button>
              </Link>
            </motion.div>
          </div>

          {/* Stats - Mobile Optimized with HTB Style */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-6 md:gap-8 px-4">
            {[
              { label: 'Active Hackers', value: `${stats.activeHackers.toLocaleString()}+`, icon: Shield, delay: 0.3 },
              { label: 'Lab Environments', value: `${stats.labEnvironments.toLocaleString()}+`, icon: Terminal, delay: 0.4 },
              { label: 'CTF Challenges', value: `${stats.ctfChallenges.toLocaleString()}+`, icon: Zap, delay: 0.5 },
              { label: 'Success Rate', value: `${stats.heroSuccessRate}%`, icon: Play, delay: 0.6 }
            ].map((stat, index) => (
              <motion.div
                key={index}
                initial={{ y: 30, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.5, delay: stat.delay }}
                whileHover={{ y: -5 }}
              >
                <div className="bg-[#2A2E33]/80 backdrop-blur-sm border border-cyber-green/30 p-4 sm:p-6 rounded-lg hover:border-cyber-green/50 hover:bg-[#2A2E33]/90 transition-all duration-300 shadow-lg shadow-black/20">
                  <stat.icon className="h-6 w-6 sm:h-8 sm:w-8 text-cyber-green mx-auto mb-2" />
                  <div className="text-lg sm:text-2xl font-bold text-cyber-green font-mono">{stat.value}</div>
                  <div className="text-xs sm:text-sm text-gray-400 font-mono">{stat.label}</div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Scroll Indicator */}
      <motion.div 
        className="absolute bottom-8 left-1/2 transform -translate-x-1/2"
        animate={{ y: [0, 10, 0] }}
        transition={{ repeat: Infinity, duration: 1.5 }}
      >
        <div className="w-6 h-10 border-2 border-primary/60 rounded-full flex justify-center items-start p-1">
          <motion.div 
            className="w-1 h-2 bg-primary rounded-full"
            animate={{ y: [0, 4, 0] }}
            transition={{ repeat: Infinity, duration: 1.5 }}
          />
        </div>
      </motion.div>
    </section>
  );
};

export default HeroSection;
