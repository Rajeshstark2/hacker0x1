import { useState, useEffect } from 'react';
import {
  CheckIcon as Check,
  BoltIcon as Zap,
  StarIcon as Star,
  ArrowDownTrayIcon as Download,
  QuestionMarkCircleIcon as HelpCircle,
  ChevronDoubleRightIcon as ChevronsRight
} from '@heroicons/react/24/outline';

// Crown component using Star icon
const Crown = Star;
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { load as loadCashfree } from '@cashfreepayments/cashfree-js';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';

const CubeIcon = ({ className = '', size = 20 }) => (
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

const Premium = () => {
  const [cubePackages, setCubePackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const [paying, setPaying] = useState<string | null>(null);

  useEffect(() => {
    const fetchPackages = async () => {
      try {
        const response = await fetch('/api/premium/packages');
        if (!response.ok) {
          throw new Error('Failed to fetch packages');
        }
        const data = await response.json();
        setCubePackages(data);
      } catch (err) {
        setError('Failed to load premium packages');
        console.error('Error fetching packages:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchPackages();
  }, []);

  const cubeUsageExamples = [
    { feature: 'Unlock Premium Courses', cost: 'Varies' },
    { feature: 'Access to Advanced Lab', cost: 'Varies' },
    { feature: 'Play Hacking Games', cost: 'Varies' },
    { feature: 'Full AI Tutor Sessions', cost: 'Varies' },
    { feature: 'Download Course Materials', cost: 'Varies' },
    { feature: 'Get Hints in a Lab', cost: 'Varies' }
  ];

  const testimonials = [
    {
      name: 'Alex Rivera',
      role: 'Security Engineer at TechCorp',
      avatar: '👨‍💻',
      quote: 'Hacker0x1 Academy transformed my career. The hands-on labs are incredibly realistic.',
      rating: 5
    },
    {
      name: 'Sarah Chen',
      role: 'Penetration Tester',
      avatar: '👩‍💼',
      quote: 'The AI tutor helped me understand complex concepts that I struggled with for years.',
      rating: 5
    },
    {
      name: 'Marcus Johnson',
      role: 'CISO at StartupXYZ',
      avatar: '🧑‍💼',
      quote: 'My entire team went through the program. Best investment we made for security training.',
      rating: 5
    }
  ];

  const exclusiveBenefits = [
    { icon: '🎯', title: 'Advanced CTF Challenges', description: 'Exclusive capture-the-flag events' },
    { icon: '🧠', title: 'AI-Powered Learning', description: 'Personalized study recommendations' },
    { icon: '🔬', title: 'Research Lab Access', description: 'Latest vulnerability discoveries' },
    { icon: '👥', title: 'Elite Community', description: 'Network with industry experts' },
    { icon: '📜', title: 'Industry Certifications', description: 'Recognized credentials' },
    { icon: '🎮', title: 'Gamified Experience', description: 'Unlock exclusive achievements' }
  ];

  // Payment handler
  const handleBuy = async (plan: any) => {
    if (!user) {
      navigate('/login');
      return;
    }
    setPaying(plan.id);
    try {
      // Call backend to create order
      const res = await fetch('/api/cubes/create-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          amount: plan.price,
          packageName: plan.name
        })
      });
      if (!res.ok) throw new Error('Failed to create order');
      const data = await res.json();
      console.log('Order response:', data);
      const payment_session_id = data.payment_session_id;
      if (!payment_session_id) {
        alert('No payment session id received!');
        return;
      }
      // Load Cashfree SDK and open checkout
      const cashfree = await loadCashfree({ mode: 'sandbox' }); // Use 'sandbox' for test keys
      cashfree.checkout({
        paymentSessionId: payment_session_id,
        redirectTarget: '_self',
      });
    } catch (err) {
      alert('Payment initiation failed. Please try again.');
      console.error('Cashfree error:', err);
    } finally {
      setPaying(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background pt-20">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">
            <div className="text-2xl text-primary mb-4">Loading Premium Packages...</div>
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background pt-20">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">
            <div className="text-2xl text-red-400 mb-4">Error Loading Packages</div>
            <div className="text-muted-foreground mb-4">{error}</div>
            <Button onClick={() => window.location.reload()} className="bg-primary hover:bg-primary/90">
              Try Again
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pt-20">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-16"
        >
          <h1 className="text-4xl md:text-6xl font-bold mb-4 flex items-center justify-center gap-2 font-identity-primary">
            <CubeIcon size={32} /> <span className="text-white drop-shadow-[0_0_8px_rgba(0,255,65,0.8)]">Get Your Cubes</span>
          </h1>
          <p className="text-xl text-muted-foreground font-mono mb-8">
            The universal currency to unlock your cybersecurity journey.
          </p>
        </motion.div>

        {/* Pricing Cards */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid md:grid-cols-3 gap-8 mb-16"
        >
          {cubePackages.map((plan, index) => (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ y: -5 }}
              className={`relative ${plan.popular ? 'scale-105' : ''}`}
            >
              <Card className={`glass-card transition-all duration-500 ${
                plan.popular 
                  ? 'border-yellow-500/50 bg-yellow-500/5' 
                  : 'border-primary/20 hover:border-primary/60'
              }`}>
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                    <span className="bg-yellow-500 text-background px-4 py-1 rounded-full text-sm font-mono flex items-center gap-1">
                      <Crown className="h-4 w-4" />
                      Best Value
                    </span>
                  </div>
                )}

                <CardHeader className="text-center pb-8">
                  <CardTitle className="text-2xl font-bold">{plan.name}</CardTitle>
                  <div className="mt-4">
                    <div className="flex items-baseline justify-center gap-2">
                      <span className="text-4xl font-bold text-primary flex items-center gap-1"><CubeIcon size={24} /> {plan.cubes}</span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-2">{plan.description}</p>
                  </div>
                </CardHeader>

                <CardContent className="space-y-6">
                  {/* Price */}
                  <div className="text-center">
                    <span className="text-3xl font-bold">₹{plan.price}</span>
                    {plan.originalPrice && (
                      <span className="text-lg text-muted-foreground line-through ml-2">
                         ₹{plan.originalPrice}
                      </span>
                    )}
                  </div>

                  {/* CTA Button */}
                  <Button 
                    className={`w-full font-mono ${
                      plan.popular 
                        ? 'bg-yellow-500 hover:bg-yellow-600 text-background' 
                        : ''
                    }`}
                    onClick={() => handleBuy(plan)}
                    disabled={paying === plan.id}
                  >
                    {paying === plan.id ? 'Processing...' : (
                      <>
                        {plan.popular && <Crown className="h-4 w-4 mr-2" />}
                        Buy {plan.name}
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>

        {/* How to use cubes */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mb-16"
        >
          <Card className="glass-card border-primary/20">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl text-primary">How to Use Your Cubes</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-primary/20">
                      <th className="text-left py-3 px-4 font-mono">Feature</th>
                      <th className="text-right py-3 px-4 font-mono text-primary">Cost</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cubeUsageExamples.map((row, index) => (
                      <tr key={index} className="border-b border-primary/10">
                        <td className="py-3 px-4 font-mono text-sm">{row.feature}</td>
                        <td className="py-3 px-4 text-right text-sm">
                          <span className="text-primary font-mono bg-primary/10 px-2 py-1 rounded flex items-center gap-1"><CubeIcon size={16} /> {row.cost}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-center text-muted-foreground mt-4 text-sm font-mono">
                New users get 10 free cubes to start!
              </p>
            </CardContent>
          </Card>
        </motion.div>

        {/* Exclusive Benefits */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mb-16"
        >
          <h2 className="text-3xl font-bold text-center text-primary mb-8 section-header">Exclusive Premium Benefits</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {exclusiveBenefits.map((benefit, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ scale: 1.05 }}
              >
                <Card className="glass-card border-primary/20 hover:border-primary/60 transition-all duration-300 h-full">
                  <CardContent className="p-6 text-center">
                    <div className="text-4xl mb-4">{benefit.icon}</div>
                    <h3 className="text-lg font-bold mb-2 font-identity-secondary">{benefit.title}</h3>
                    <p className="text-sm text-muted-foreground">{benefit.description}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Testimonials */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="mb-16"
        >
          <h2 className="text-3xl font-bold text-center text-primary mb-8 section-header">What Our Members Say</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {testimonials.map((testimonial, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -5 }}
              >
                <Card className="glass-card border-primary/20 hover:border-primary/60 transition-all duration-300 h-full">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="text-3xl">{testimonial.avatar}</div>
                      <div>
                        <h4 className="font-bold">{testimonial.name}</h4>
                        <p className="text-sm text-muted-foreground">{testimonial.role}</p>
                      </div>
                    </div>
                    <div className="flex mb-3">
                      {[...Array(testimonial.rating)].map((_, i) => (
                        <Star key={i} className="h-4 w-4 fill-yellow-500 text-yellow-500" />
                      ))}
                    </div>
                    <p className="text-sm italic">"{testimonial.quote}"</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Final CTA */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="text-center"
        >
          <Card className="glass-card border-primary/30 bg-gradient-to-r from-primary/10 to-secondary/10 max-w-2xl mx-auto">
            <CardContent className="p-8">
              <h3 className="text-2xl font-bold text-primary mb-4 section-header">Ready to Start Hacking?</h3>
              <p className="text-muted-foreground mb-6">
                Get your cubes and unlock instant access to our entire library of courses, labs, and games.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button className="font-mono">
                  <ChevronsRight className="h-4 w-4 mr-2" />
                  Get Cubes
                </Button>
                <Button variant="outline" className="font-mono">
                  <HelpCircle className="h-4 w-4 mr-2" />
                  Learn More
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
};

export default Premium;
