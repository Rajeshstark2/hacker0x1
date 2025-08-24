
import { Terminal, Shield, Zap, Mail } from 'lucide-react';

const Footer = () => {
  const footerSections = [
    {
      title: 'Learn',
      links: [
        'Beginner Courses',
        'Advanced Labs',
        'CTF Challenges',
        'Certifications'
      ]
    },
    {
      title: 'Practice',
      links: [
        'Vulnerable Labs',
        'Bug Bounty Prep',
        'Penetration Testing',
        'Malware Analysis'
      ]
    },
    {
      title: 'Community',
      links: [
        'Discord Server',
        'Forums',
        'Study Groups',
        'Mentorship'
      ]
    },
    {
      title: 'Resources',
      links: [
        'Documentation',
        'Blog',
        'Cheat Sheets',
        'Tool Library'
      ]
    }
  ];

  return (
    <footer className="bg-card/50 border-t border-primary/20 py-16">
      <div className="container mx-auto px-4">
        {/* Main Footer Content */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-8 mb-12">
          {/* Brand Section */}
          <div className="lg:col-span-2">
            <div className="flex items-center space-x-2 mb-4">
              <div className="terminal-border rounded-lg p-2">
                <Terminal className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-primary neon-text">Hacker0x1</h3>
                <p className="text-xs text-muted-foreground font-mono">Academy</p>
              </div>
            </div>
            <p className="text-muted-foreground mb-6 leading-relaxed">
              The most advanced cybersecurity learning platform. 
              Learn to break, master to defend.
            </p>
            <div className="flex space-x-4">
              <div className="w-10 h-10 glass-card rounded-lg flex items-center justify-center border border-primary/30 hover:border-primary/60 transition-colors cursor-pointer">
                <Shield className="h-5 w-5 text-primary" />
              </div>
              <div className="w-10 h-10 glass-card rounded-lg flex items-center justify-center border border-primary/30 hover:border-primary/60 transition-colors cursor-pointer">
                <Terminal className="h-5 w-5 text-primary" />
              </div>
              <div className="w-10 h-10 glass-card rounded-lg flex items-center justify-center border border-primary/30 hover:border-primary/60 transition-colors cursor-pointer">
                <Zap className="h-5 w-5 text-primary" />
              </div>
              <div className="w-10 h-10 glass-card rounded-lg flex items-center justify-center border border-primary/30 hover:border-primary/60 transition-colors cursor-pointer">
                <Mail className="h-5 w-5 text-primary" />
              </div>
            </div>
          </div>

          {/* Footer Links */}
          {footerSections.map((section, index) => (
            <div key={index}>
              <h4 className="text-lg font-semibold text-foreground mb-4 font-mono">
                {section.title}
              </h4>
              <ul className="space-y-2">
                {section.links.map((link, linkIndex) => (
                  <li key={linkIndex}>
                    <a
                      href="#"
                      className="text-muted-foreground hover:text-primary transition-colors duration-300 text-sm font-mono"
                    >
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Newsletter Section */}
        <div className="glass-card p-6 rounded-lg border border-primary/20 mb-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between text-center md:text-left gap-4">
            <div className="mb-2 md:mb-0 flex-1">
              <h4 className="text-lg sm:text-xl font-bold text-foreground mb-2 leading-snug">
                Stay Updated with <span className="text-primary">Latest Threats</span>
              </h4>
              <p className="text-muted-foreground font-mono text-sm sm:text-base">
                Get weekly cybersecurity insights and new lab releases
              </p>
            </div>
            <div className="w-full md:w-auto flex flex-col sm:flex-row gap-2 sm:items-center">
              <input
                type="email"
                placeholder="hacker@email.com"
                className="w-full sm:w-64 px-4 py-2 bg-background border border-primary/30 rounded-lg focus:border-primary focus:outline-none font-mono text-sm"
              />
              <button className="w-full sm:w-auto px-6 py-2 bg-primary text-background rounded-lg hover:bg-primary/90 transition-all duration-300 font-mono text-sm">
                Subscribe
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-primary/20 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <p className="text-muted-foreground font-mono text-sm mb-4 md:mb-0">
              © 2024 Hacker0x1 Academy. All rights reserved. | 
              <span className="text-primary"> Hack responsibly.</span>
            </p>
            <div className="flex space-x-6">
              <a href="#" className="text-muted-foreground hover:text-primary transition-colors font-mono text-sm">
                Privacy Policy
              </a>
              <a href="#" className="text-muted-foreground hover:text-primary transition-colors font-mono text-sm">
                Terms of Service
              </a>
              <a href="#" className="text-muted-foreground hover:text-primary transition-colors font-mono text-sm">
                Bug Bounty
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
