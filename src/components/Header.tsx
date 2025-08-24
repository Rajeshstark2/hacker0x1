import { useState, useEffect, useRef } from 'react';
import {
  CommandLineIcon as Terminal,
  Bars3Icon as Menu,
  XMarkIcon as X,
  BoltIcon as Zap,
  UserIcon as User,
  GiftIcon as Gift,
  CreditCardIcon as CreditCard,
  CogIcon as Settings,
  ShieldCheckIcon as Shield,
  ArrowRightOnRectangleIcon as LogOut,
  ChevronDownIcon as ChevronDown,
  UserPlusIcon as UserPlus
} from '@heroicons/react/24/outline';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '@/context/AuthContext';
import CubesDisplay from './CubesDisplay';
const DUMMY_IMAGE = 'https://www.gravatar.com/avatar/?d=mp&f=y';

// Hack The Box style cube SVG
const CubeIcon = ({ className = "", size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <g filter="url(#glow)">
      <path d="M12 2L21 7V17L12 22L3 17V7L12 2Z" stroke="#94fc13" strokeWidth="2" fill="#1A1A1A"/>
      <path d="M12 22V12" stroke="#94fc13" strokeWidth="2"/>
      <path d="M21 7L12 12L3 7" stroke="#94fc13" strokeWidth="2"/>
    </g>
    <defs>
      <filter id="glow" x="-10" y="-10" width="44" height="44" filterUnits="userSpaceOnUse">
        <feDropShadow dx="0" dy="0" stdDeviation="2" floodColor="#94fc13"/>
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
      <button onClick={() => setIsProfileMenuOpen(prev => !prev)} className="flex items-center gap-2 px-2 py-1 rounded-full bg-[#2C2C2C] hover:bg-[#1A1A1A] border border-cyber-green/30 shadow transition-all" tabIndex={0}>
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
        <span className="text-white font-bold text-sm">{user.name || user.username || 'User'}</span>
        <ChevronDown className="h-4 w-4 text-green-400" />
      </button>
      <div className={`absolute right-0 mt-2 w-56 bg-[#2C2C2C] border border-cyber-green/50 rounded-xl shadow-xl z-50 transition-opacity duration-200 ${isProfileMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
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
              <span>Cubes:</span>
              <CubesDisplay />
            </div>
          </div>
        </div>
        <Link to="/profile" className="flex items-center px-4 py-3 hover:bg-[#1A1A1A] text-white transition">
          <User className="w-4 h-4 mr-2 text-cyber-green" /> Profile
        </Link>
        <Link to="/refer" className="flex items-center px-4 py-3 hover:bg-[#1A1A1A] text-white transition">
          <UserPlus className="w-4 h-4 mr-2 text-cyan-400" /> Refer a Friend
        </Link>
        <Link to="/billing" className="flex items-center px-4 py-3 hover:bg-[#1A1A1A] text-white w-full transition">
          <CreditCard className="w-4 h-4 mr-2 text-blue-400" /> Billing
        </Link>
        <Link to="/settings" className="flex items-center px-4 py-3 hover:bg-[#1A1A1A] text-white w-full transition">
          <Settings className="w-4 h-4 mr-2 text-gray-400" /> Settings
        </Link>
        <Link to="/gifts" className="flex items-center px-4 py-3 hover:bg-[#1A1A1A] text-white w-full transition">
          <Gift className="w-4 h-4 mr-2 text-yellow-400" /> Gifts
        </Link>
        <button onClick={handleLogout} className="flex items-center px-4 py-3 hover:bg-[#1A1A1A] text-red-500 w-full font-bold border-t border-cyber-green/30 transition">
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

  useEffect(() => {
    // Prevent background scroll when mobile menu is open
    document.body.style.overflow = isMenuOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isMenuOpen]);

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
        <div className="flex items-center gap-6 min-w-0 lg:min-w-[200px]">
          <Link to="/" className="flex items-center space-x-2 group">
            <motion.div
              className="terminal-border rounded-lg p-2 group-hover:scale-110 transition-transform duration-300"
              whileHover={{ rotate: 360 }}
              transition={{ duration: 0.5 }}
            >
              <Terminal className="h-6 w-6 text-primary" />
            </motion.div>
            <div className="hidden sm:block">
              <h1 className="text-xl font-iceland brand-text">Hacker0x1</h1>
              <p className="text-xs text-muted-foreground">Academy</p>
            </div>
            <div className="sm:hidden">
              <h1 className="text-lg font-iceland brand-text">Hacker0x1</h1>
            </div>
          </Link>
        </div>
        {/* Center: Nav Links (hidden on login/register) */}
        {!isAuthPage && (
          <nav className="flex-1 flex justify-center items-center">
            <div className="hidden lg:flex items-center space-x-6">
              {navItemsWithAdmin.map((item) => (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`nav-text text-foreground hover:text-primary transition-colors duration-300 relative group ${
                    location.pathname === item.href ? 'text-primary' : ''
                  }`}
                  onClick={(e) => {
                    if (item.href.startsWith('#')) {
                      e.preventDefault();
                      const id = item.href.slice(1);
                      const el = document.getElementById(id);
                      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                  }}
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
        {/* Right: Actions */}
        <div className="flex items-center gap-2 md:gap-4 min-w-0 md:min-w-[200px] justify-end">
          {/* Desktop Actions (hidden on login/register) */}
          {!isAuthPage && (
            <div className="hidden lg:flex items-center gap-4">
              {user ? (
                <>
                  <Link to="/purchase-cubes">
                    <button className="flex items-center gap-2 bg-[#2C2C2C] border border-cyber-green/50 rounded-lg px-4 py-2 text-cyber-green btn-text shadow hover:bg-cyber-green hover:text-black transition-all font-mono">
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
                    <button className="flex items-center gap-2 bg-[#2A2E33] border border-primary rounded-lg px-4 py-2 text-primary btn-text shadow transition-all hover:bg-primary hover:text-background">
                      Login
                    </button>
                  </Link>
                  <Link to="/register">
                    <button className="flex items-center gap-2 bg-primary/10 border border-primary rounded-lg px-4 py-2 text-primary btn-text shadow transition-all hover:bg-primary hover:text-black">
                      Register
                    </button>
                  </Link>
                </>
              )}
            </div>
          )}

          {/* Mobile Hamburger Menu */}
          {!isAuthPage && (
            <div className="lg:hidden">
              <button
                className="p-3 rounded-full focus:outline-none focus:ring-2 focus:ring-primary ml-2 transition-all duration-200 active:scale-95"
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                aria-label={isMenuOpen ? 'Close navigation' : 'Open navigation'}
                aria-expanded={isMenuOpen}
                aria-controls="mobile-nav-drawer"
              >
                {isMenuOpen ? <X className="h-8 w-8 text-primary" /> : <Menu className="h-8 w-8 text-primary" />}
              </button>
            </div>
          )}
        </div>
      </div>
      {/* Mobile Nav Drawer */}
      {isMenuOpen && !isAuthPage && (
        <>
          {/* Overlay */}
          <div
            className="fixed inset-0 bg-black bg-opacity-70 z-40 transition-opacity duration-300"
            onClick={() => setIsMenuOpen(false)}
            aria-label="Close navigation overlay"
            tabIndex={-1}
          />
          {/* Drawer */}
          <aside
            id="mobile-nav-drawer"
            className="fixed top-0 right-0 h-full w-4/5 max-w-xs bg-[#1A1A1A]/95 backdrop-blur-md z-50 flex flex-col pt-10 pb-8 px-6 rounded-l-2xl shadow-2xl animate-slide-in-right border-l border-primary/20 focus:outline-none overflow-y-auto scroll-smooth"
            tabIndex={0}
            aria-modal="true"
            role="dialog"
          >
            {/* Close Button */}
            <button
              className="absolute top-4 right-4 p-3 rounded-full bg-[#2A2E33]/80 hover:bg-[#1A1A1A]/90 text-primary focus:outline-none focus:ring-2 focus:ring-primary shadow backdrop-blur-sm"
              onClick={() => setIsMenuOpen(false)}
              aria-label="Close navigation"
            >
              <X className="h-8 w-8" />
            </button>
            <nav className="flex-1 flex flex-col gap-7 text-lg font-bold mt-8 overflow-y-auto">
              {navItemsWithAdmin.map((item) => (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`nav-text py-4 px-4 rounded-xl hover:bg-[#2A2E33]/60 transition-colors text-2xl font-semibold ${location.pathname === item.href ? 'text-primary font-extrabold' : 'text-foreground'}`}
                  onClick={(e) => {
                    if (item.href.startsWith('#')) {
                      e.preventDefault();
                      const id = item.href.slice(1);
                      const el = document.getElementById(id);
                      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                    setIsMenuOpen(false);
                  }}
                  tabIndex={0}
                >
                  {item.name}
                </Link>
              ))}
            </nav>
            <div className="my-8 border-t border-primary/20" />
            <div className="flex flex-col gap-6">
              {user ? (
                <>
                  <Link to="/purchase-cubes" onClick={() => setIsMenuOpen(false)}>
                    <button className="w-full flex items-center gap-3 bg-[#2C2C2C]/80 border border-cyber-green/50 rounded-xl px-5 py-4 text-cyber-green btn-text shadow hover:bg-cyber-green hover:text-black transition-all text-xl font-mono backdrop-blur-sm">
                      <CubeIcon size={24} />
                      Purchase Cubes
                    </button>
                  </Link>
                  <div className="flex items-center gap-3 mt-3">
                    <CubesDisplay />
                    <span className="text-base text-muted-foreground">Cubes</span>
                  </div>
                  <div className="mt-6">
                    <ProfileMenu user={user} logout={logout} />
                  </div>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => setIsMenuOpen(false)}>
                    <button className="w-full flex items-center gap-3 bg-[#2A2E33]/80 border border-primary rounded-xl px-5 py-4 text-primary btn-text shadow transition-all hover:bg-primary hover:text-background text-xl backdrop-blur-sm">
                      Login
                    </button>
                  </Link>
                  <Link to="/register" onClick={() => setIsMenuOpen(false)}>
                    <button className="w-full flex items-center gap-3 bg-primary/10 border border-primary rounded-xl px-5 py-4 text-primary btn-text shadow transition-all hover:bg-primary hover:text-black text-xl backdrop-blur-sm">
                      Register
                    </button>
                  </Link>
                </>
              )}
            </div>
          </aside>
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
