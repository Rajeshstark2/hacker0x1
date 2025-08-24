import {
  ShieldCheckIcon as Shield,
  CommandLineIcon as Terminal,
  BugAntIcon as Bug,
  MagnifyingGlassIcon as Search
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
    <section className="py-12 sm:py-20 relative overflow-hidden">
      <div className="container mx-auto px-4">
        {/* Section Header - Mobile Optimized */}
        <div className="text-center mb-8 sm:mb-16">
          <h2 className="text-2xl sm:text-3xl md:text-5xl font-bold mb-4 font-identity-primary">
            <span className="text-cyber-green">Choose Your Path</span>
          </h2>
          <p className="text-base sm:text-xl text-gray-400 font-mono max-w-2xl mx-auto px-4">
            AI-curated learning journeys designed for every skill level
          </p>
        </div>

        {/* Learning Paths Grid - Mobile Optimized */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {paths.map((path, index) => (
            <HTBCard
              key={index}
              variant={index === 0 ? 'featured' : 'default'}
              className="h-full"
            >
              <HTBCardHeader>
                {/* Icon */}
                <div className="mb-4">
                  <path.icon className="h-10 w-10 sm:h-12 sm:w-12 text-cyber-green group-hover:scale-110 transition-transform duration-300" />
                </div>

                {/* Title */}
                <HTBCardTitle className="text-lg sm:text-xl">{path.title}</HTBCardTitle>
                <p className="text-cyber-green/80 font-mono text-xs sm:text-sm mb-3">{path.subtitle}</p>
              </HTBCardHeader>

              <HTBCardContent>
                {/* Description */}
                <HTBCardDescription className="mb-4 sm:mb-6">
                  {path.description}
                </HTBCardDescription>

                {/* Stats */}
                <div className="space-y-2 mb-4 sm:mb-6">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-gray-400 font-mono">Duration:</span>
                    <span className="text-xs text-gray-200 font-mono">{path.duration}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-gray-400 font-mono">Labs:</span>
                    <span className="text-xs text-gray-200 font-mono">{path.labs}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-gray-400 font-mono">Level:</span>
                    <span className="text-xs text-cyber-green font-mono">{path.difficulty}</span>
                  </div>
                </div>
              </HTBCardContent>

              <HTBCardFooter>
                {/* CTA Button */}
                <HTBCardButton variant="primary">
                  Start Mission
                </HTBCardButton>
              </HTBCardFooter>
            </HTBCard>
          ))}
        </div>

        {/* Bottom CTA - Mobile Optimized */}
        <div className="text-center mt-8 sm:mt-12 px-4">
          <p className="text-gray-400 font-mono mb-4 text-sm sm:text-base">
            Not sure which path to choose?
          </p>
          <button className="w-full sm:w-auto px-6 py-3 bg-cyber-green text-black rounded-lg hover:bg-cyber-green/80 transition-all duration-300 font-mono text-sm sm:text-base">
            Take Assessment Quiz
          </button>
        </div>
      </div>
    </section>
  );
};

export default LearningPaths;
