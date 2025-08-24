
import { useEffect, useState } from 'react';

const StatsSection = () => {
  const [counters, setCounters] = useState({
    students: 0,
    labs: 0,
    certificates: 0,
    success: 0
  });

  const [finalValues, setFinalValues] = useState({
    students: 7000,
    labs: 350,
    certificates: 5950,
    success: 65
  });

  useEffect(() => {
    // Fetch homepage statistics
    const fetchStats = async () => {
      try {
        const response = await fetch('/api/homepage-stats');
        if (response.ok) {
          const data = await response.json();
          setFinalValues({
            students: data.activeStudents,
            labs: data.handsOnLabs,
            certificates: data.certificatesEarned,
            success: data.statsSuccessRate
          });
        }
      } catch (error) {
        console.error('Error fetching homepage stats:', error);
        // Keep default values if fetch fails
      }
    };

    fetchStats();
  }, []);

  useEffect(() => {
    const duration = 2000; // 2 seconds
    const steps = 50;
    const interval = duration / steps;

    const timer = setInterval(() => {
      setCounters(prev => ({
        students: Math.min(prev.students + finalValues.students / steps, finalValues.students),
        labs: Math.min(prev.labs + finalValues.labs / steps, finalValues.labs),
        certificates: Math.min(prev.certificates + finalValues.certificates / steps, finalValues.certificates),
        success: Math.min(prev.success + finalValues.success / steps, finalValues.success)
      }));
    }, interval);

    setTimeout(() => clearInterval(timer), duration);

    return () => clearInterval(timer);
  }, [finalValues]);

  const stats = [
    {
      value: Math.floor(counters.students).toLocaleString() + '+',
      label: 'Active Students',
      sublabel: 'Learning & Growing',
      color: 'text-primary'
    },
    {
      value: Math.floor(counters.labs).toLocaleString() + '+',
      label: 'Hands-on Labs',
      sublabel: 'Real Environments',
      color: 'text-secondary'
    },
    {
      value: Math.floor(counters.certificates).toLocaleString() + '+',
      label: 'Certificates Earned',
      sublabel: 'Career Boosters',
      color: 'text-yellow-400'
    },
    {
      value: Math.floor(counters.success) + '%',
      label: 'Success Rate',
      sublabel: 'Industry Recognition',
      color: 'text-green-400'
    }
  ];

  return (
    <section className="py-20 relative overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-5">
        <div 
          className="w-full h-full"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%2300ff41' fill-opacity='0.1'%3E%3Ccircle cx='30' cy='30' r='1'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
            backgroundSize: '60px 60px'
          }}
        />
      </div>

      <div className="container mx-auto px-4 relative z-10">
        {/* Header */}
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-5xl font-bold mb-4 font-identity-primary">
            Trusted by <span className="text-primary">Thousands</span>
          </h2>
          <p className="text-xl text-muted-foreground font-mono">
            Join the fastest-growing cybersecurity community
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
          {stats.map((stat, index) => (
            <div
              key={index}
              className="text-center group hover:scale-105 transition-transform duration-300"
            >
              <div className="glass-card p-8 rounded-lg border border-primary/20 hover:border-primary/40 transition-all duration-300">
                <div className={`text-4xl md:text-5xl font-bold ${stat.color} neon-text mb-2`}>
                  {stat.value}
                </div>
                <div className="text-lg font-semibold text-foreground mb-1">
                  {stat.label}
                </div>
                <div className="text-sm text-muted-foreground font-mono">
                  {stat.sublabel}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Call to Action */}
        <div className="text-center mt-16">
          <div className="glass-card p-8 rounded-lg border border-primary/30 max-w-2xl mx-auto">
            <h3 className="text-2xl font-bold text-foreground mb-4 section-header">
              Ready to Join the Elite?
            </h3>
            <p className="text-muted-foreground mb-6 font-mono">
              Start your journey today and become part of the next generation of cybersecurity experts
            </p>
            <button className="px-8 py-3 bg-primary text-background rounded-lg hover:bg-primary/90 transition-all duration-300 font-mono font-bold">
              Begin Your Training
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default StatsSection;
