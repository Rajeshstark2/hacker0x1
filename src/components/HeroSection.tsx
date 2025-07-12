import { useState, useEffect, useRef } from 'react';
import { Terminal, Play, Shield, Zap } from 'lucide-react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

const HeroSection = () => {
  const [typedText, setTypedText] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);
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

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden matrix-bg" ref={containerRef}>
      {/* Animated Grid Background */}
      <div className="absolute inset-0 animate-grid opacity-20"></div>

      {/* Floating Particles */}
      <div className="absolute top-1/4 left-1/4 w-2 h-2 bg-primary rounded-full animate-pulse opacity-50 floating" style={{ animationDelay: '0.5s' }}></div>
      <div className="absolute top-3/4 left-1/5 w-3 h-3 bg-secondary rounded-full animate-pulse opacity-40 floating" style={{ animationDelay: '1.5s' }}></div>
      <div className="absolute top-1/3 right-1/4 w-4 h-4 bg-primary rounded-full animate-pulse opacity-30 floating" style={{ animationDelay: '2.5s' }}></div>
      <div className="absolute bottom-1/4 right-1/5 w-2 h-2 bg-secondary rounded-full animate-pulse opacity-60 floating" style={{ animationDelay: '3.5s' }}></div>

      <motion.div 
        className="container mx-auto px-4 py-20 relative z-10"
        style={{ opacity, scale, y }}
      >
        <div className="text-center max-w-4xl mx-auto">
          {/* Terminal Header */}
          <motion.div 
            initial={{ y: -50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="inline-block mb-8"
          >
            <div className="glass-card terminal-border terminal-scan-line rounded-lg p-4 max-w-md mx-auto">
              <div className="flex items-center space-x-2 mb-2">
                <div className="w-3 h-3 rounded-full bg-destructive"></div>
                <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                <div className="w-3 h-3 rounded-full bg-primary"></div>
                <span className="text-xs text-muted-foreground font-mono ml-2">Hacker0x1@academy:~$</span>
              </div>
              <div className="text-left font-mono text-sm">
                <span className="text-primary">$</span> 
                <span className="text-foreground ml-2">cd /hack-the-world</span>
              </div>
            </div>
          </motion.div>

          {/* Main Title */}
          <motion.h1 
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="text-4xl md:text-7xl font-bold mb-6"
          >
            <span className="text-white drop-shadow-[0_0_8px_rgba(0,255,65,0.8)]">
              Hacker0x1 Academy
            </span>
          </motion.h1>

          {/* Typed Subtitle */}
          <div className="h-16 flex items-center justify-center mb-8">
            <p className="text-xl md:text-2xl text-primary font-mono">
              {typedText}
              <span className="animate-pulse">|</span>
            </p>
          </div>

          {/* Description */}
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.6 }}
            className="text-lg md:text-xl text-muted-foreground mb-12 max-w-2xl mx-auto leading-relaxed"
          >
            Master cybersecurity through hands-on labs, real-world CTF challenges, 
            and AI-powered personalized learning. From zero to elite hacker.
          </motion.p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Link to="/courses">
                <Button className="group relative px-8 py-4 bg-primary text-background rounded-lg hover:bg-primary/90 transition-all duration-300 font-mono flex items-center justify-center space-x-2 overflow-hidden btn-cyber">
                  <Play className="h-5 w-5" />
                  <span>Start Learning</span>
                </Button>
              </Link>
            </motion.div>
            
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Link to="/labs">
                <Button variant="outline" className="px-8 py-4 border-2 border-primary text-primary rounded-lg hover:bg-primary hover:text-background transition-all duration-300 font-mono flex items-center justify-center space-x-2">
                  <Terminal className="h-5 w-5" />
                  <span>Try Free Labs</span>
                </Button>
              </Link>
            </motion.div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {[
              { label: 'Active Hackers', value: '10,000+', icon: Shield, delay: 0.3 },
              { label: 'Lab Environments', value: '500+', icon: Terminal, delay: 0.4 },
              { label: 'CTF Challenges', value: '1,200+', icon: Zap, delay: 0.5 },
              { label: 'Success Rate', value: '94%', icon: Play, delay: 0.6 }
            ].map((stat, index) => (
              <motion.div 
                key={index} 
                initial={{ y: 30, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.5, delay: stat.delay }}
                whileHover={{ y: -5 }}
              >
                <div className="glass-card p-6 rounded-lg hover:border-primary/40 transition-all duration-300 glow-hover">
                  <stat.icon className="h-8 w-8 text-primary mx-auto mb-2" />
                  <div className="text-2xl font-bold text-primary neon-text">{stat.value}</div>
                  <div className="text-sm text-muted-foreground font-mono">{stat.label}</div>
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
