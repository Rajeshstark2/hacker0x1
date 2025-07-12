import { useState, useEffect, useRef } from 'react';
import { Terminal, Menu, X, Zap, User, Gift, CreditCard, Settings, Shield, LogOut, ChevronDown, UserPlus } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '@/context/AuthContext';
import CubesDisplay from './CubesDisplay';
const DUMMY_IMAGE = 'https://www.gravatar.com/avatar/?d=mp&f=y';

// Hack The Box style cube SVG
const CubeIcon = ({ className = "", size = 20 }) => (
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

const ProfileMenu = ({ user, logout }: { user: any, logout: () => void }) => {
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleLogout = () => {
    logout();
    setIsProfileMenuOpen(false);
  };

  return (
    <div className="relative" ref={profileMenuRef}>
      <button onClick={() => setIsProfileMenuOpen(prev => !prev)} className="flex items-center gap-2 px-2 py-1 rounded-full bg-[#232b39] hover:bg-[#1a232f] border border-[#2d3a2f] shadow transition-all" tabIndex={0}>
        {/* Avatar logic: emoji or image */}
        {user.profileImage && /[\u{1F300}-\u{1FAFF}]/u.test(user.profileImage) ? (
          <span className="text-2xl md:text-3xl flex items-center justify-center w-8 h-8 rounded-full border-2 border-green-400 bg-black">{user.profileImage}</span>
        ) : (
          <img
            src={user.profileImage || DUMMY_IMAGE}
            alt="Profile"
            className="w-8 h-8 rounded-full border-2 border-green-400 bg-black object-cover"
            title="Profile"
          />
        )}
        <span className="text-white font-mono font-bold text-sm">{user.name || user.username || 'User'}</span>
        <ChevronDown className="h-4 w-4 text-green-400" />
      </button>
      <div className={`absolute right-0 mt-2 w-56 bg-[#181f2a] border border-green-400 rounded-xl shadow-xl z-50 transition-opacity duration-200 ${isProfileMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
        <div className="px-4 py-3 border-b border-green-900 flex items-center gap-2">
          {/* Avatar logic in dropdown */}
          {user.profileImage && /[\u{1F300}-\u{1FAFF}]/u.test(user.profileImage) ? (
            <span className="text-2xl md:text-3xl flex items-center justify-center w-8 h-8 rounded-full border-2 border-green-400 bg-black">{user.profileImage}</span>
          ) : (
            <img
              src={user.profileImage || DUMMY_IMAGE}
              alt="Profile"
              className="w-8 h-8 rounded-full border-2 border-green-400 bg-black object-cover"
            />
          )}
          <div>
            <div className="font-bold text-green-400 truncate">{user.username}</div>
            <div className="text-xs text-muted-foreground flex items-center gap-1">
              <span className="font-mono">Cubes:</span>
              <CubesDisplay />
            </div>
          </div>
        </div>
        <Link to="/profile" className="flex items-center px-4 py-3 hover:bg-[#20293a] text-white transition">
          <User className="w-4 h-4 mr-2 text-green-400" /> Profile
        </Link>
        <Link to="/refer" className="flex items-center px-4 py-3 hover:bg-[#20293a] text-white transition">
          <UserPlus className="w-4 h-4 mr-2 text-cyan-400" /> Refer a Friend
        </Link>
        <Link to="/billing" className="flex items-center px-4 py-3 hover:bg-[#20293a] text-white w-full transition">
          <CreditCard className="w-4 h-4 mr-2 text-blue-400" /> Billing
        </Link>
        <Link to="/settings" className="flex items-center px-4 py-3 hover:bg-[#20293a] text-white w-full transition">
          <Settings className="w-4 h-4 mr-2 text-gray-400" /> Settings
        </Link>
        <Link to="/gifts" className="flex items-center px-4 py-3 hover:bg-[#20293a] text-white w-full transition">
          <Gift className="w-4 h-4 mr-2 text-yellow-400" /> Gifts
        </Link>
        <button onClick={handleLogout} className="flex items-center px-4 py-3 hover:bg-[#20293a] text-red-500 w-full font-bold border-t border-green-900 transition">
          <LogOut className="w-4 h-4 mr-2 text-red-500" /> Logout
        </button>
      </div>
    </div>
  );
};

const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const { user, logout } = useAuth();

  const navItems = [
    { name: 'Courses', href: '/courses' },
    { name: 'Labs', href: '/labs' },
    { name: 'Games', href: '/games' },
    { name: 'AI Tutor', href: '/ai-tutor' },
    { name: 'Certificates', href: '/certificates' },
    { name: 'Blog', href: '/blog' },
  ];
  // Add admin link for admin users
  const adminNavItem = { name: 'Admin', href: '/admin' };
  const navItemsWithAdmin = user && user.role === 'admin'
    ? [...navItems, adminNavItem]
    : navItems;

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Only show logo/brand for login/register or admin
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';
  const isAdminPage = location.pathname.startsWith('/admin');

  return (
    <motion.div
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      className={`fixed top-0 w-full z-50 transition-all duration-300 ${
        scrolled 
          ? 'glass-card border-b border-primary/30 backdrop-blur-xl' 
          : 'bg-transparent'
      }`}
    >
      <div className="container mx-auto px-4 py-3 flex items-center justify-between">
        {/* Header Layout: Left (Logo), Center (Nav), Right (Actions) */}
        {/* Left: Logo */}
        <div className="flex items-center gap-6 min-w-[200px]">
          <Link to="/" className="flex items-center space-x-2 group">
            <motion.div 
              className="terminal-border rounded-lg p-2 group-hover:scale-110 transition-transform duration-300"
              whileHover={{ rotate: 360 }}
              transition={{ duration: 0.5 }}
            >
              <Terminal className="h-6 w-6 text-primary" />
            </motion.div>
            <div>
              <h1 className="text-xl font-bold text-primary neon-text">Hacker0x1</h1>
              <p className="text-xs text-muted-foreground font-mono">Academy</p>
            </div>
          </Link>
        </div>
        {/* Hamburger for mobile */}
        <button
          className="lg:hidden p-2 rounded focus:outline-none"
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          aria-label="Toggle navigation"
        >
          {isMenuOpen ? <X className="h-7 w-7 text-primary" /> : <Menu className="h-7 w-7 text-primary" />}
        </button>
        {/* Center: Nav Links (hidden on login/register) */}
        {!isAuthPage && (
          <nav className="flex-1 flex justify-center items-center">
            <div className="hidden lg:flex items-center space-x-6">
              {navItemsWithAdmin.map((item) => (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`text-foreground hover:text-primary transition-colors duration-300 font-mono relative group ${
                    location.pathname === item.href ? 'text-primary' : ''
                  }`}
                >
                  {item.name}
                  <span className={`absolute -bottom-1 left-0 h-0.5 bg-primary transition-all duration-300 ${
                    location.pathname === item.href ? 'w-full' : 'w-0 group-hover:w-full'
                  }`}></span>
                </Link>
              ))}
            </div>
          </nav>
        )}
        {/* Right: Actions (hidden on login/register) */}
        {!isAuthPage && (
          <div className="hidden lg:flex items-center gap-4 min-w-[200px] justify-end">
            {user ? (
              <>
                <Link to="/purchase-cubes">
                  <button className="flex items-center gap-2 bg-[#101c11] border border-[#80FF00] rounded-lg px-4 py-2 text-[#80FF00] font-mono font-bold shadow hover:bg-[#162a1a] transition-all">
                    <CubeIcon size={20} />
                    Purchase Cubes
                  </button>
                </Link>
                <CubesDisplay />
                <ProfileMenu user={user} logout={logout} />
              </>
            ) : (
              <>
                <Link to="/login">
                  <button className="flex items-center gap-2 bg-[#232b39] border border-primary rounded-lg px-4 py-2 text-primary font-mono font-bold shadow transition-all hover:bg-primary hover:text-background">
                    Login
                  </button>
                </Link>
                <Link to="/register">
                  <button className="flex items-center gap-2 bg-[#101c11] border border-[#39ff14] rounded-lg px-4 py-2 text-[#39ff14] font-mono font-bold shadow transition-all hover:bg-[#39ff14] hover:text-background">
                    Register
                  </button>
                </Link>
              </>
            )}
          </div>
        )}
      </div>
      {/* Mobile Nav Drawer */}
      {isMenuOpen && !isAuthPage && (
        <>
          {/* Overlay */}
          <div
            className="fixed inset-0 bg-black bg-opacity-60 z-40 transition-opacity duration-300"
            onClick={() => setIsMenuOpen(false)}
            aria-label="Close navigation overlay"
          />
          {/* Drawer */}
          <div className="fixed top-0 right-0 h-full w-4/5 max-w-xs bg-[#181f2a] z-50 flex flex-col pt-6 px-6 rounded-l-2xl shadow-2xl animate-slide-in-right">
            {/* Close Button */}
            <button
              className="absolute top-4 right-4 p-2 rounded-full bg-[#232b39] hover:bg-[#10151c] text-primary focus:outline-none shadow"
              onClick={() => setIsMenuOpen(false)}
              aria-label="Close navigation"
            >
              <X className="h-7 w-7" />
            </button>
            <nav className="flex flex-col gap-6 text-lg font-bold font-mono mt-10">
              {navItemsWithAdmin.map((item) => (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`py-3 px-3 rounded-lg hover:bg-[#232b39] transition-colors text-xl ${location.pathname === item.href ? 'text-primary font-extrabold' : 'text-foreground'}`}
                  onClick={() => setIsMenuOpen(false)}
                >
                  {item.name}
                </Link>
              ))}
            </nav>
            <div className="my-6 border-t border-primary/20" />
            <div className="flex flex-col gap-4">
              {user ? (
                <>
                  <Link to="/purchase-cubes" onClick={() => setIsMenuOpen(false)}>
                    <button className="w-full flex items-center gap-2 bg-[#101c11] border border-[#80FF00] rounded-lg px-4 py-3 text-[#80FF00] font-mono font-bold shadow hover:bg-[#162a1a] transition-all text-lg">
                      <CubeIcon size={22} />
                      Purchase Cubes
                    </button>
                  </Link>
                  <div className="flex items-center gap-2 mt-2">
                    <CubesDisplay />
                    <span className="text-xs text-muted-foreground">Cubes</span>
                  </div>
                  <div className="mt-4">
                    <ProfileMenu user={user} logout={logout} />
                  </div>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => setIsMenuOpen(false)}>
                    <button className="w-full flex items-center gap-2 bg-[#232b39] border border-primary rounded-lg px-4 py-3 text-primary font-mono font-bold shadow transition-all hover:bg-primary hover:text-background text-lg">
                      Login
                    </button>
                  </Link>
                  <Link to="/register" onClick={() => setIsMenuOpen(false)}>
                    <button className="w-full flex items-center gap-2 bg-[#101c11] border border-[#39ff14] rounded-lg px-4 py-3 text-[#39ff14] font-mono font-bold shadow transition-all hover:bg-[#39ff14] hover:text-background text-lg">
                      Register
                    </button>
                  </Link>
                </>
              )}
            </div>
          </div>
          <style>{`
            @keyframes slide-in-right {
              from { transform: translateX(100%); opacity: 0; }
              to { transform: translateX(0); opacity: 1; }
            }
            .animate-slide-in-right {
              animation: slide-in-right 0.3s cubic-bezier(0.4,0,0.2,1);
            }
          `}</style>
        </>
      )}
    </motion.div>
  );
};

export default Header;
