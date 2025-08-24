import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Routes, Route, useLocation } from "react-router-dom";
import Index from "./pages/Index";
import Courses from "./pages/Courses";
import CourseDetail from "./pages/CourseDetail";
import CourseLearning from "./pages/CourseLearning";
import Labs from "./pages/Labs";
import Certificates from "./pages/Certificates";
import CertificateVerification from "./pages/CertificateVerification";
import Dashboard from "./pages/Dashboard";
import AITutor from "./pages/AITutor";
import Games from "./pages/Games";
import GameDetail from "./pages/GameDetail";
import Blog from "./pages/Blog";
import Premium from "./pages/Premium";
import NotFound from "./pages/NotFound";
import { AuthProvider } from '@/context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminLayout from './components/admin/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminCourses from './pages/admin/AdminCourses';
import AdminModules from './pages/admin/AdminModules';
import AdminUsers from './pages/admin/AdminUsers';
import AdminGames from './pages/admin/AdminGames';
import AdminCertificates from './pages/admin/AdminCertificates';
import AdminCubes from './pages/admin/AdminCubes';
import AdminPremium from './pages/admin/AdminPremium';
import AdminXP from './pages/admin/AdminXP';
import AdminAITutor from './pages/admin/AdminAITutor';
import AdminHomepageStats from './pages/admin/AdminHomepageStats';
import Header from './components/Header';
import UserProfile from './pages/UserProfile';
import RequireAuth from './components/RequireAuth';
import AddModule from './pages/admin/AddModule';
import Billing from './pages/Billing';
import AdminFeedback from './pages/admin/AdminFeedback';
import { CubesProvider } from './context/CubesContext';
import AdminReferrals from './pages/admin/AdminReferrals';
import AdminAnnouncements from './pages/admin/AdminAnnouncements';
import Refer from './pages/Refer';
import SuccessCourseCompletion from './pages/SuccessCourseCompletion';
import AdminGifts from './pages/admin/AdminGifts';
import Gifts from './pages/Gifts';
import { useEffect, useState } from 'react';
import { useAuth } from './context/AuthContext';
import { GiftIcon } from '@heroicons/react/24/outline';
import { useNavigate } from 'react-router-dom';
import { CourseAnalytics } from './pages/admin';
import UserLevels from './pages/UserLevels';
import { AdminBlogs } from './pages/admin';
import PurchaseCubesSuccess from './pages/PurchaseCubesSuccess';
import Settings from './pages/Settings';
import AuthAction from './pages/AuthAction';

const queryClient = new QueryClient();

const GlobalGiftPopup = () => {
  const { user, fetchWithAuth } = useAuth();
  const [show, setShow] = useState(false);
  const [gifts, setGifts] = useState([]);
  const navigate = useNavigate();
  const location = useLocation();

  const handleViewGifts = () => {
    setShow(false);
    sessionStorage.setItem('hideGiftPopup', '1');
    navigate('/gifts');
  };

  useEffect(() => {
    if (!user) return;
    let interval: any;
    const fetchGifts = async () => {
      try {
        if (sessionStorage.getItem('hideGiftPopup') === '1' && location.pathname === '/gifts') {
          setShow(false);
          return;
        }
        const res = await fetchWithAuth('/api/gifts');
        const data = await res.json();
        const unclaimed = data.filter((g: any) => !g.claimed);
        setGifts(unclaimed);
        setShow(unclaimed.length > 0 && location.pathname !== '/gifts' && sessionStorage.getItem('hideGiftPopup') !== '1');
      } catch {}
    };
    fetchGifts();
    interval = setInterval(fetchGifts, 30000);
    return () => clearInterval(interval);
  }, [user, fetchWithAuth, location.pathname]);

  // Hide popup after all gifts are claimed (even after claim), but show again if new gifts are available after reload
  useEffect(() => {
    if (gifts.length === 0 && show) setShow(false);
  }, [gifts, show]);

  // Reset hideGiftPopup flag if new gifts are available
  useEffect(() => {
    if (gifts.length > 0) {
      sessionStorage.removeItem('hideGiftPopup');
    }
  }, [gifts]);

  if (!show || !user || location.pathname === '/gifts') return null;
  return (
    <div className="fixed top-0 left-0 w-full h-full z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={() => setShow(false)}>
      <div className="bg-[#181f2a] rounded-2xl shadow-2xl p-8 max-w-md w-full relative flex flex-col items-center border-4 border-[#39ff14]" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-center gap-2 mb-4">
          <GiftIcon className="h-10 w-10 text-[#39ff14] animate-bounce" />
          <span className="font-mono text-3xl font-bold text-[#39ff14]">Gift</span>
          <span className="font-mono text-3xl font-bold bg-gradient-to-r from-[#00cfff] to-[#a259ff] bg-clip-text text-transparent ml-2">Center</span>
          {/* Sparkle icon SVG inline for neon blue */}
          <svg className="w-8 h-8 text-[#00cfff] animate-pulse ml-2" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path d="M12 2v2m0 16v2m10-10h-2M4 12H2m15.07-7.07l-1.41 1.41M6.34 17.66l-1.41 1.41m12.02 0l-1.41-1.41M6.34 6.34L4.93 4.93"/>
            <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2" fill="none"/>
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-[#39ff14] mb-2 font-mono">🎁 You have {gifts.length} gift{gifts.length > 1 ? 's' : ''} to claim!</h2>
        <p className="text-gray-400 font-mono mb-4">Click below to view and claim your rewards.</p>
        <button className="bg-gradient-to-r from-[#39ff14] to-[#00cfff] hover:from-[#00cfff] hover:to-[#a259ff] text-black font-bold px-6 py-2 rounded-lg shadow-lg w-full" onClick={handleViewGifts}>View Gifts</button>
      </div>
    </div>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <AuthProvider>
        <CubesProvider>
          <Header />
          <GlobalGiftPopup />
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/courses" element={<Courses />} />
            <Route path="/course/:courseId" element={<CourseDetail />} />
            <Route path="/course/:courseId/learn" element={<CourseLearning />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/success-course-completion" element={<SuccessCourseCompletion />} />
            <Route path="/gifts" element={<Gifts />} />
            <Route path="/purchase-cubes/success" element={<PurchaseCubesSuccess />} />
            <Route path="/auth-action" element={<AuthAction />} />
            <Route element={<RequireAuth />}>
              <Route path="/labs" element={<Labs />} />
              <Route path="/certificates" element={<Certificates />} />
              <Route path="/certificates/verify/:certificateNumber" element={<CertificateVerification />} />
              <Route path="/ai-tutor" element={<AITutor />} />
              <Route path="/games" element={<Games />} />
              <Route path="/games/:gameSlug" element={<GameDetail />} />
              <Route path="/purchase-cubes" element={<Premium />} />
              <Route path="/profile" element={<UserProfile />} />
              <Route path="/billing" element={<Billing />} />
              <Route path="/refer" element={<Refer />} />
              <Route path="/user-levels" element={<UserLevels />} />
              <Route path="/settings" element={<Settings />} />
              {/* Admin Routes */}
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminDashboard />} />
                <Route path="gifts" element={<AdminGifts />} />
                <Route path="courses" element={<AdminCourses />} />
                <Route path="modules" element={<AdminModules />} />
                <Route path="courses/:courseId/add-module" element={<AddModule />} />
                <Route path="courses/:courseId/modules" element={<AdminModules />} />
                <Route path="users" element={<AdminUsers />} />
                <Route path="cubes" element={<AdminCubes />} />
                <Route path="ai-tutor" element={<AdminAITutor />} />
                <Route path="homepage-stats" element={<AdminHomepageStats />} />
                <Route path="premium" element={<AdminPremium />} />
                <Route path="feedback" element={<AdminFeedback />} />
                <Route path="games" element={<AdminGames />} />
                <Route path="blogs" element={<AdminBlogs />} />
                <Route path="certificates" element={<AdminCertificates />} />
                <Route path="referrals" element={<AdminReferrals />} />
                <Route path="announcements" element={<AdminAnnouncements />} />
                <Route path="course-analytics" element={<CourseAnalytics />} />
                <Route path="course-analytics/:courseId" element={<CourseAnalytics />} />
                <Route path="xp" element={<AdminXP />} />
              </Route>
            </Route>
            <Route path="/blog" element={<Blog />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </CubesProvider>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
