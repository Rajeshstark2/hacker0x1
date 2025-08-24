
import { Terminal, Shield, Zap, User } from 'lucide-react';

const FeaturesSection = () => {
  const features = [
    {
      icon: Terminal,
      title: 'Interactive Labs',
      description: 'Real-world vulnerable environments to practice safely',
      details: ['Docker-based sandboxes', 'OWASP Top 10 scenarios', 'Instant reset capability'],
      accent: 'border-primary'
    },
    {
      icon: Zap,
      title: 'AI-Powered Learning',
      description: 'Personalized curriculum that adapts to your pace',
      details: ['Smart recommendations', 'Weakness detection', 'Progress optimization'],
      accent: 'border-secondary'
    },
    {
      icon: Shield,
      title: 'CTF Challenges',
      description: 'Competitive hacking challenges with global leaderboards',
      details: ['Daily challenges', 'Team competitions', 'Skill-based matching'],
      accent: 'border-yellow-500'
    },
    {
      icon: User,
      title: 'Expert Mentorship',
      description: 'Learn from industry professionals and ethical hackers',
      details: ['Live Q&A sessions', '1-on-1 mentoring', 'Career guidance'],
      accent: 'border-purple-500'
    }
  ];

  return (
    <section className="py-20 relative">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-5xl font-bold mb-6">
            <span className="section-header">Why Choose</span> <span className="cyber-identity">Hacker0x1?</span>
          </h2>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
            Experience the most advanced cybersecurity learning platform with cutting-edge technology
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-2 gap-8">
          {features.map((feature, index) => (
            <div
              key={index}
              className={`glass-card p-8 rounded-lg border-2 ${feature.accent} hover:shadow-lg hover:shadow-primary/10 transition-all duration-500 group`}
            >
              <div className="flex items-start space-x-4">
                {/* Icon */}
                <div className={`p-3 rounded-lg border ${feature.accent} bg-card/50 group-hover:scale-110 transition-transform duration-300`}>
                  <feature.icon className="h-8 w-8 text-primary" />
                </div>

                <div className="flex-1">
                  {/* Title */}
                  <h3 className="text-2xl font-bold text-foreground mb-3 group-hover:text-primary transition-colors duration-300 font-identity-secondary">
                    {feature.title}
                  </h3>
                  
                  {/* Description */}
                  <p className="text-muted-foreground mb-6 leading-relaxed">
                    {feature.description}
                  </p>

                  {/* Details List */}
                  <ul className="space-y-2">
                    {feature.details.map((detail, detailIndex) => (
                      <li key={detailIndex} className="flex items-center space-x-2">
                        <div className="w-2 h-2 bg-primary rounded-full"></div>
                        <span className="text-sm text-muted-foreground font-mono">{detail}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Learn More Link */}
                  <button className="mt-6 text-primary font-mono text-sm hover:text-primary/80 transition-colors duration-300 group">
                    Learn more →
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Terminal Demo Section */}
        <div className="mt-20">
          <div className="glass-card terminal-border rounded-lg p-6 max-w-4xl mx-auto">
            <div className="flex items-center space-x-2 mb-4">
              <div className="w-3 h-3 rounded-full bg-destructive"></div>
              <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
              <div className="w-3 h-3 rounded-full bg-primary"></div>
              <span className="text-sm text-muted-foreground font-mono ml-4">TerminalBot AI Assistant</span>
            </div>
            
            <div className="font-mono text-sm space-y-2">
              <div className="text-primary">$ ./start-learning --mode=interactive</div>
              <div className="text-muted-foreground">Initializing Hacker0x1 Academy...</div>
              <div className="text-muted-foreground">Loading AI tutor...</div>
              <div className="text-foreground">
                <span className="text-secondary">TerminalBot:</span> Welcome, future hacker! 
                Ready to dive into your first SQL injection lab?
              </div>
              <div className="text-primary animate-pulse">$ _</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
