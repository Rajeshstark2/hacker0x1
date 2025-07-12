import { Shield, Terminal, Bug, Search } from 'lucide-react';

const LearningPaths = () => {
  const paths = [
    {
      title: 'Beginner Hacker',
      subtitle: 'Zero to Hero',
      description: 'Start your cybersecurity journey with fundamentals',
      icon: Shield,
      color: 'from-green-500/20 to-emerald-500/20',
      borderColor: 'border-green-500/30',
      duration: '6 weeks',
      labs: 25,
      difficulty: 'Beginner'
    },
    {
      title: 'Penetration Tester',
      subtitle: 'Red Team Focus',
      description: 'Master offensive security and penetration testing',
      icon: Terminal,
      color: 'from-red-500/20 to-pink-500/20',
      borderColor: 'border-red-500/30',
      duration: '12 weeks',
      labs: 45,
      difficulty: 'Advanced'
    },
    {
      title: 'Bug Bounty Hunter',
      subtitle: 'Real World Impact',
      description: 'Find vulnerabilities in live applications',
      icon: Bug,
      color: 'from-yellow-500/20 to-orange-500/20',
      borderColor: 'border-yellow-500/30',
      duration: '10 weeks',
      labs: 35,
      difficulty: 'Expert'
    },
    {
      title: 'Digital Forensics',
      subtitle: 'Cyber Detective',
      description: 'Investigate cyber crimes and analyze evidence',
      icon: Search,
      color: 'from-blue-500/20 to-cyan-500/20',
      borderColor: 'border-blue-500/30',
      duration: '8 weeks',
      labs: 30,
      difficulty: 'Intermediate'
    }
  ];

  return (
    <section className="py-20 relative overflow-hidden">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-5xl font-bold mb-4">
            <span className="text-white drop-shadow-[0_0_8px_rgba(0,255,65,0.8)]">Choose Your Path</span>
          </h2>
          <p className="text-xl text-muted-foreground font-mono max-w-2xl mx-auto">
            AI-curated learning journeys designed for every skill level
          </p>
        </div>

        {/* Learning Paths Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {paths.map((path, index) => (
            <div
              key={index}
              className={`glass-card p-6 rounded-lg border ${path.borderColor} hover:border-primary/60 transition-all duration-500 group cursor-pointer`}
            >
              {/* Background Gradient */}
              <div className={`absolute inset-0 bg-gradient-to-br ${path.color} rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-500`}></div>
              
              <div className="relative z-10">
                {/* Icon */}
                <div className="mb-4">
                  <path.icon className="h-12 w-12 text-primary group-hover:scale-110 transition-transform duration-300" />
                </div>

                {/* Title */}
                <h3 className="text-xl font-bold text-foreground mb-2">{path.title}</h3>
                <p className="text-primary font-mono text-sm mb-3">{path.subtitle}</p>
                
                {/* Description */}
                <p className="text-muted-foreground text-sm mb-6 leading-relaxed">
                  {path.description}
                </p>

                {/* Stats */}
                <div className="space-y-2 mb-6">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-muted-foreground font-mono">Duration:</span>
                    <span className="text-xs text-foreground font-mono">{path.duration}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-muted-foreground font-mono">Labs:</span>
                    <span className="text-xs text-foreground font-mono">{path.labs}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-muted-foreground font-mono">Level:</span>
                    <span className="text-xs text-primary font-mono">{path.difficulty}</span>
                  </div>
                </div>

                {/* CTA Button */}
                <button className="w-full py-2 border border-primary text-primary rounded-md hover:bg-primary hover:text-background transition-all duration-300 font-mono text-sm group-hover:border-primary/80">
                  Start Journey
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="text-center mt-12">
          <p className="text-muted-foreground font-mono mb-4">
            Not sure which path to choose?
          </p>
          <button className="px-6 py-3 bg-secondary text-background rounded-lg hover:bg-secondary/90 transition-all duration-300 font-mono">
            Take Assessment Quiz
          </button>
        </div>
      </div>
    </section>
  );
};

export default LearningPaths;
