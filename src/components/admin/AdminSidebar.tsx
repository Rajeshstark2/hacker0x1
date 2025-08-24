import { NavLink } from 'react-router-dom';
import {
  CommandLineIcon as Terminal,
  ChartBarIcon as BarChart3,
  BookOpenIcon as BookOpen,
  RectangleStackIcon as Layers,
  UsersIcon as Users,
  PuzzlePieceIcon as Gamepad2,
  TrophyIcon as Award,
  GiftIcon as Gift,
  BoltIcon as Zap,
  StarIcon as Crown,
  MegaphoneIcon as Megaphone,
  ChatBubbleLeftRightIcon as MessageCircle,
  LinkIcon as Link,
  AcademicCapIcon as AcademicCap,
  ChartBarIcon as ChartBar,
  XMarkIcon as X
} from '@heroicons/react/24/outline';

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
  { to: '/admin/ai-tutor', label: 'AI Tutor', icon: AcademicCap },
  { to: '/admin/homepage-stats', label: 'Homepage Stats', icon: ChartBar },
  { to: '/admin/premium', label: 'Premium', icon: Crown },
  { to: '/admin/certificates', label: 'Certificates', icon: Award },
  { to: '/admin/referrals', label: 'Referrals', icon: Link },
  { to: '/admin/announcements', label: 'Announcements', icon: Megaphone },
  { to: '/admin/feedback', label: 'Feedback', icon: MessageCircle },
];

interface AdminSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AdminSidebar({ isOpen, onClose }: AdminSidebarProps) {
  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 md:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        bg-[#1A1A1A] border-r border-[#94fc13]/20 min-h-screen w-64 p-6 flex flex-col shadow-2xl
        fixed md:static top-0 left-0 z-50 transform transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        <div className="h-14" />

        {/* Close button for mobile */}
        <button
          onClick={onClose}
          className="md:hidden absolute top-4 right-4 p-2 text-[#94fc13] hover:bg-[#94fc13]/10 rounded-lg transition-colors"
        >
          <X className="w-6 h-6" />
        </button>

        {/* Admin Panel Header */}
        <div className="mb-8">
          <h2 className="text-xl font-bold section-header text-[#94fc13] mb-2">Admin Panel</h2>
          <div className="h-px bg-gradient-to-r from-[#94fc13]/50 to-transparent"></div>
        </div>

      <nav className="flex-1 space-y-1">
        {links.map(link => (
          <NavLink
            key={link.to}
            to={link.to}
            onClick={() => onClose()} // Close sidebar on navigation for mobile
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 group ${
                isActive
                  ? 'bg-[#94fc13]/10 text-[#94fc13] border border-[#94fc13]/20 shadow-lg'
                  : 'text-gray-300 hover:bg-[#2A2A2A] hover:text-[#94fc13] hover:border hover:border-[#94fc13]/10'
              }`
            }
          >
            <link.icon className="h-5 w-5 transition-transform group-hover:scale-110" />
            <span className="font-medium nav-text text-sm">{link.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="mt-8 pt-4 border-t border-[#94fc13]/20">
        <div className="text-xs text-gray-500 text-center">
          Admin Dashboard v2.0
        </div>
      </div>
    </aside>
    </>
  );
}