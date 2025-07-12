import { NavLink } from 'react-router-dom';
import { Terminal, BarChart3, BookOpen, Layers, Users, Gamepad2, Award, Crown, Gift, Zap } from 'lucide-react';

const links = [
  { to: '/admin', label: 'Dashboard', icon: BarChart3 },
  { to: '/admin/gifts', label: 'Gifts', icon: Gift },
  { to: '/admin/courses', label: 'Courses', icon: BookOpen },
  { to: '/admin/modules', label: 'Modules', icon: Layers },
  { to: '/admin/games', label: 'Games', icon: Gamepad2 },
  { to: '/admin/blogs', label: 'Blogs', icon: BookOpen },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/xp', label: 'XP', icon: Zap },
  { to: '/admin/cubes', label: 'Cubes', icon: Terminal },
  { to: '/admin/premium', label: 'Premium', icon: Crown },
  { to: '/admin/certificates', label: 'Certificates', icon: Award },
  { to: '/admin/referrals', label: 'Referrals', icon: '🔗' },
  { to: '/admin/announcements', label: 'Announcements', icon: '📣' },
  { to: '/admin/feedback', label: 'Feedback', icon: '💬' },
];

export default function AdminSidebar() {
  return (
    <aside className="bg-black border-r border-green-400 min-h-screen w-64 p-4 flex flex-col">
      <div className="h-14" />
      <nav className="flex-1 space-y-2">
        {links.map(link => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-2 rounded transition-all font-mono ${
                isActive
                  ? 'bg-[#232b39] text-[#39ff14] shadow-lg'
                  : 'text-cyan-400 hover:bg-[#181f2a] hover:text-[#39ff14]'
              }`
            }
          >
            {typeof link.icon === 'string' ? (
              <span>{link.icon}</span>
            ) : (
              <link.icon className="h-5 w-5" />
            )}
            {link.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
} 