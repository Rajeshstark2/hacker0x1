import React, { useState, useEffect } from 'react';
import { BarChart3, BookOpen, Award, Trophy, Edit3, Upload, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

// Helper for spider web chart
function getRadarPolygonPoints(cx, cy, r, points) {
  return Array.from({length: points}).map((_, i) => {
    const angle = (Math.PI * 2 * i) / points;
    return `${cx + r * Math.sin(angle)},${cy - r * Math.cos(angle)}`;
  }).join(' ');
}
function getRadarPolygonPointsFromValues(values, cx, cy, maxR) {
  const max = Math.max(1, ...values);
  return values.map((v, i) => {
    const angle = (Math.PI * 2 * i) / values.length;
    const r = (v / max) * maxR;
    return `${cx + r * Math.sin(angle)},${cy - r * Math.cos(angle)}`;
  }).join(' ');
}

// Custom Cube Icon
const CubeIcon = ({ className = "", size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className}>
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

const DUMMY_IMAGE = 'https://www.gravatar.com/avatar/?d=mp&f=y';

const AVATARS = [
  { id: 1, name: 'Cyber Ghost', image: '👻' },
  { id: 2, name: 'Digital Ninja', image: '🥷' },
  { id: 3, name: 'Code Hacker', image: '👾' },
  { id: 4, name: 'Security Bot', image: '🤖' },
  { id: 5, name: 'Alien', image: '👽' },
  { id: 6, name: 'Pirate', image: '🏴‍☠️' },
  { id: 7, name: 'Robot', image: '🦾' },
  { id: 8, name: 'Wizard', image: '🧙‍♂️' },
  { id: 9, name: 'Nerd', image: '🤓' },
  { id: 10, name: 'Detective', image: '🕵️‍♂️' },
  { id: 11, name: 'Samurai', image: '🗡️' },
  { id: 12, name: 'Vampire', image: '🧛‍♂️' },
  { id: 13, name: 'Ghost', image: '💀' },
  { id: 14, name: 'Alien Monster', image: '👾' },
  { id: 15, name: 'Cool Cat', image: '😎' },
  { id: 16, name: 'Bear', image: '🐻' },
  { id: 17, name: 'Dog', image: '🐶' },
  { id: 18, name: 'Fox', image: '🦊' },
  { id: 19, name: 'Owl', image: '🦉' },
  { id: 20, name: 'Penguin', image: '🐧' }
];

const isValidImageUrl = (str) => {
  // Simple check for URL (http/https or data:image)
  return typeof str === 'string' && (str.startsWith('http') || str.startsWith('data:image'));
};

const UserProfile = () => {
  const { user, fetchWithAuth, setUser } = useAuth();
  const [xpModalOpen, setXpModalOpen] = useState(false);
  const [profileData, setProfileData] = useState({
    cubes: 0,
    completedCourses: 0,
    certificates: 0,
    level: 1,
    xp: 0,
    xpHistory: []
  });
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [avatarSelectionOpen, setAvatarSelectionOpen] = useState(false);
  const [selectedAvatar, setSelectedAvatar] = useState(null);
  const [customImageFile, setCustomImageFile] = useState(null);
  const [customImagePreview, setCustomImagePreview] = useState(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [showAllAvatars, setShowAllAvatars] = useState(false);

  // User activity data for spider web chart
  const activityData = {
    courses: user?.unlockedCourses?.length || 0,
    labs: user?.labsCompleted || 0,
    games: user?.gamesPlayed || 0,
    feedback: user?.feedbackGiven || 0,
    gifts: user?.giftsClaimed || 0,
    certificates: user?.certificatesEarned || 0,
  };

  // Calculate real user data
  useEffect(() => {
    if (user) {
      // Calculate level based on XP (simple formula: level = Math.floor(xp / 100) + 1)
      const level = Math.floor((user.xp || 0) / 100) + 1;
      
      // Calculate completed courses from unlocked courses
      const completedCourses = user.unlockedCourses ? user.unlockedCourses.length : 0;
      
      setProfileData({
        cubes: user.cubes || 0,
        completedCourses: completedCourses,
        certificates: 0, // TODO: Fetch from certificates API
        level: level,
        xp: user.xp || 0,
        xpHistory: [] // TODO: Fetch from XP history API
      });
    }
  }, [user]);

  const handleAvatarSelect = (avatar) => {
    setSelectedAvatar(avatar);
    setCustomImageFile(null);
    setCustomImagePreview(null);
    // Save emoji as profileImage
    const updatedUser = { ...user, profileImage: avatar.image };
    setUser(updatedUser);
    localStorage.setItem('user', JSON.stringify(updatedUser));
  };

  const handleCustomImageUpload = async (event) => {
    const file = event.target.files[0];
    if (file) {
      setCustomImageFile(file);
      setSelectedAvatar(null);
      // Show preview immediately
      const reader = new FileReader();
      reader.onload = (e) => {
        setCustomImagePreview(e.target.result);
      };
      reader.readAsDataURL(file);
      // Upload to backend as binary
      try {
        const formData = new FormData();
        formData.append('profileImage', file);
        const res = await axios.post(`/api/users/${user._id}/profile-image`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        if (res.data && res.data.url) {
          // Save the returned image URL to user context and localStorage
          const updatedUser = { ...user, profileImage: res.data.url };
          setUser(updatedUser);
          localStorage.setItem('user', JSON.stringify(updatedUser));
        }
      } catch (err) {
        // Optionally show error
        console.error('Image upload failed:', err);
      }
    }
  };

  const handleSaveProfile = async () => {
    setIsUpdating(true);
    try {
      let newProfileImage = user?.profileImage;

      if (selectedAvatar) {
        // Save selected avatar emoji as profile image
        newProfileImage = selectedAvatar.image;
      } else if (customImagePreview) {
        // TODO: Upload custom image to server and get URL
        newProfileImage = customImagePreview;
      }

      // Update user profile
      if (newProfileImage !== user?.profileImage) {
        const updatedUser = { ...user, profileImage: newProfileImage };
        setUser(updatedUser);
        localStorage.setItem('user', JSON.stringify(updatedUser));
        
        // TODO: Send update to backend API
        // await fetchWithAuth(`/api/users/${user._id}`, {
        //   method: 'PATCH',
        //   headers: { 'Content-Type': 'application/json' },
        //   body: JSON.stringify({ profileImage: newProfileImage })
        // });
      }

      setEditProfileOpen(false);
      setSelectedAvatar(null);
      setCustomImageFile(null);
      setCustomImagePreview(null);
      setShowAllAvatars(false);
    } catch (error) {
      console.error('Error updating profile:', error);
    } finally {
      setIsUpdating(false);
    }
  };

  const formatJoinedDate = (dateString) => {
    if (!dateString) return 'Unknown';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  // Get the current profile image to display
  const getProfileImage = () => {
    if (customImagePreview) {
      return { type: 'custom', src: customImagePreview };
    }
    if (selectedAvatar) {
      return { type: 'avatar', emoji: selectedAvatar.image };
    }
    if (user?.profileImage) {
      if (isValidImageUrl(user.profileImage)) {
        return { type: 'uploaded', src: user.profileImage };
      } else if (user.profileImage.length <= 3) { // likely emoji
        return { type: 'avatar', emoji: user.profileImage };
      }
    }
    return { type: 'default', emoji: '👤' };
  };

  const currentProfile = getProfileImage();
  const displayedAvatars = showAllAvatars ? AVATARS : AVATARS.slice(0, 8);

  return (
    <div className="min-h-screen bg-[#181f2a] relative overflow-x-hidden">
      {/* Subtle animated background lines */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        {[...Array(12)].map((_, i) => (
          <div
            key={i}
            className="absolute left-0 w-full h-0.5 bg-gradient-to-r from-[#39ff14]/20 to-cyan-400/10 animate-moveLine"
            style={{ top: `${i * 8}%`, animationDelay: `${i * 0.2}s`, opacity: 0.12 + 0.08 * (i % 3) }}
          />
        ))}
        </div>
      {/* Two-step vertical spacer */}
      <div className="h-12"></div>
      <div className="h-12"></div>
      {/* Progress/Stats Bar at Top Center */}
      <div className="relative z-20 flex justify-center w-full max-w-6xl mx-auto px-2 md:px-6 mb-8">
        <div className="inline-flex flex-wrap items-center gap-3 bg-gradient-to-r from-[#1a2230] to-[#162a2a] border border-[#80FF00]/30 rounded-2xl px-6 py-4 shadow-lg backdrop-blur-sm mx-auto">
          {/* User Cubes */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <CubeIcon size={24} className="text-[#80FF00] drop-shadow-[0_0_8px_#80FF00]" />
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-[#80FF00] rounded-full animate-pulse"></div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-[#80FF00] font-mono">{profileData.cubes}</div>
              <div className="text-xs text-gray-400 font-mono uppercase tracking-wider">Cubes</div>
            </div>
          </div>
          {/* Separator */}
          <div className="w-px h-8 bg-gradient-to-b from-transparent via-[#80FF00]/50 to-transparent"></div>
          {/* Courses Completed */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <BookOpen className="w-6 h-6 text-cyan-400 drop-shadow-[0_0_8px_#00FFFF]" />
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-cyan-400 rounded-full animate-pulse"></div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-cyan-400 font-mono">{profileData.completedCourses}</div>
              <div className="text-xs text-gray-400 font-mono uppercase tracking-wider">Courses</div>
                </div>
              </div>
          {/* Separator */}
          <div className="w-px h-8 bg-gradient-to-b from-transparent via-[#80FF00]/50 to-transparent"></div>
          {/* Certificates */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <Award className="w-6 h-6 text-yellow-400 drop-shadow-[0_0_8px_#FFD700]" />
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-yellow-400 rounded-full animate-pulse"></div>
        </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-400 font-mono">{profileData.certificates}</div>
              <div className="text-xs text-gray-400 font-mono uppercase tracking-wider">Certs</div>
            </div>
          </div>
          {/* Separator */}
          <div className="w-px h-8 bg-gradient-to-b from-transparent via-[#80FF00]/50 to-transparent"></div>
          {/* Level */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <Trophy className="w-6 h-6 text-purple-400 drop-shadow-[0_0_8px_#a259ff]" />
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-purple-400 rounded-full animate-pulse"></div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-400 font-mono">{profileData.level}</div>
              <div className="text-xs text-gray-400 font-mono uppercase tracking-wider">Level</div>
            </div>
          </div>
          {/* Separator */}
          <div className="w-px h-8 bg-gradient-to-b from-transparent via-[#80FF00]/50 to-transparent"></div>
          {/* Total XP */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <svg className="w-6 h-6 text-yellow-400 drop-shadow-[0_0_8px_#FFD700]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-yellow-400 rounded-full animate-pulse"></div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-400 font-mono">{profileData.xp}</div>
              <div className="text-xs text-gray-400 font-mono uppercase tracking-wider">XP</div>
            </div>
          </div>
          {/* Separator */}
          <div className="w-px h-8 bg-gradient-to-b from-transparent via-[#80FF00]/50 to-transparent"></div>
          {/* XP Details Button */}
          <button
            onClick={() => setXpModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-500/20 to-pink-500/20 border border-purple-500/30 rounded-lg hover:from-purple-500/30 hover:to-pink-500/30 transition-all duration-300 group"
          >
            <BarChart3 className="h-5 w-5 text-purple-400 group-hover:text-purple-300" />
            <span className="text-purple-400 group-hover:text-purple-300 font-mono text-sm">
                XP Details
            </span>
          </button>
        </div>
      </div>
      {/* Main content: two columns, small profile card left, rest right */}
      <div className="relative z-10 flex flex-col md:flex-row gap-6 max-w-6xl mx-auto px-2 md:px-6">
        {/* Left Sidebar - Small Profile Card */}
        <div className="w-full md:w-64 flex-shrink-0 p-0 md:p-0">
          <div className="bg-gradient-to-b from-[#1a2230] to-[#162a2a] border border-[#80FF00]/30 rounded-2xl p-4 md:p-4 shadow-lg backdrop-blur-sm h-full flex flex-col items-center">
            {/* Profile Image Section */}
            <div className="flex flex-col items-center mb-4">
              <div className="relative group">
                <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-gradient-to-br from-[#80FF00]/20 to-cyan-400/20 border-2 border-[#80FF00]/50 flex items-center justify-center text-2xl md:text-3xl mb-2 overflow-hidden animate-pulse">
                  {currentProfile.type === 'custom' || currentProfile.type === 'uploaded' ? (
                    <img 
                      src={currentProfile.src} 
                      alt="Profile" 
                      className="w-full h-full object-cover animate-fadeIn"
                    />
                  ) : (
                    <span className="text-4xl md:text-5xl animate-bounce-slow">{currentProfile.emoji}</span>
                  )}
                </div>
                <button
                  onClick={() => setEditProfileOpen(true)}
                  className="absolute -bottom-2 -right-2 w-7 h-7 md:w-9 md:h-9 bg-gradient-to-r from-[#80FF00] to-cyan-400 rounded-full flex items-center justify-center text-white shadow-lg hover:scale-110 transition-transform duration-200 animate-bounce-slow"
                >
                  <Edit3 size={14} className="md:w-5 md:h-5" />
              </button>
              </div>
              {/* User Info */}
              <div className="text-center">
                <h2 className="text-base md:text-lg font-bold text-white font-mono mb-1">{user?.name || 'Anonymous'}</h2>
                <p className="text-gray-400 text-xs md:text-sm font-mono">@{user?.username || 'user'}</p>
                <p className="text-gray-500 text-xs mt-1">Joined {formatJoinedDate(user?.createdAt)}</p>
              </div>
            </div>
            {/* Quick Stats */}
            <div className="space-y-2 w-full">
              <div className="flex items-center justify-between bg-[#181f2a]/50 rounded-lg px-3 py-1">
                <span className="text-gray-400 text-xs">Role</span>
                <span className={`font-mono text-xs capitalize px-3 py-0.5 rounded-full font-bold shadow border-2
                  ${user?.role === 'admin' ? 'bg-green-900/80 border-green-400 text-green-300' : 'bg-blue-900/80 border-blue-400 text-blue-300'}`}>{user?.role || 'student'}</span>
              </div>
              <div className="flex items-center justify-between bg-[#181f2a]/50 rounded-lg px-3 py-1">
                <span className="text-gray-400 text-xs">Status</span>
                <span className="text-green-400 font-mono text-xs">{user?.isActive ? 'Active' : 'Inactive'}</span>
              </div>
            </div>
          </div>
        </div>
        {/* Right Content - Main Profile Content (add more sections here as needed) */}
        <div className="flex-1 flex flex-col items-center">
          {/* User Level Progress Section */}
          <div className="w-full max-w-xl bg-gradient-to-br from-[#181f2a] to-[#232b39] border border-[#80FF00]/30 rounded-2xl p-6 mb-8 shadow-lg backdrop-blur-md">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <Trophy className="w-7 h-7 text-purple-400 drop-shadow-[0_0_8px_#a259ff] animate-bounce-slow" />
                <span className="text-xl md:text-2xl font-bold text-purple-300 font-mono">Level Progress</span>
              </div>
              <span className="text-sm text-gray-400 font-mono">XP: {profileData.xp} / {(profileData.level) * 100}</span>
            </div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex flex-col items-center">
                <span className="text-3xl font-bold text-purple-400 font-mono">{profileData.level}</span>
                <span className="text-xs text-gray-400 font-mono">Current</span>
                </div>
              <div className="flex-1 mx-4">
                {/* Progress Bar */}
                <div className="w-full h-4 bg-[#232b39] border border-[#80FF00]/20 rounded-full relative overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#80FF00] via-cyan-400 to-purple-500 rounded-full shadow-lg transition-all duration-700"
                    style={{ width: `${Math.min(100, ((profileData.xp % 100) / 100) * 100)}%` }}
                  ></div>
                  {/* XP marker dots */}
                  {[...Array(5)].map((_, i) => (
                    <div
                      key={i}
                      className="absolute top-1/2 -translate-y-1/2"
                      style={{ left: `${(i * 25)}%` }}
                    >
                      <div className="w-1.5 h-1.5 rounded-full bg-[#80FF00]/60"></div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-3xl font-bold text-cyan-400 font-mono">{profileData.level + 1}</span>
                <span className="text-xs text-gray-400 font-mono">Next</span>
              </div>
            </div>
            <div className="flex justify-between mt-2 text-xs text-gray-400 font-mono">
              <span>XP to next level: <span className="text-[#80FF00] font-bold">{100 - (profileData.xp % 100)}</span></span>
              <span>Total XP: <span className="text-cyan-400 font-bold">{profileData.xp}</span></span>
            </div>
          </div>
          {/* Hacker Rank Section */}
          <div className="w-full max-w-xl bg-gradient-to-br from-[#181f2a] to-[#232b39] border border-cyan-400/30 rounded-2xl p-6 mb-8 shadow-lg backdrop-blur-md">
            <div className="flex items-center gap-3 mb-4">
              <svg className="w-7 h-7 text-cyan-400 animate-bounce-slow" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 2l2.09 6.26L20 9.27l-5 3.64L16.18 21 12 17.27 7.82 21 9 12.91l-5-3.64 5.91-.01z" />
              </svg>
              <span className="text-xl md:text-2xl font-bold text-cyan-300 font-mono tracking-wide">Hacker Rank</span>
            </div>
            {/* Top 3 Users (mock data) */}
            <div className="flex flex-col gap-3 mb-4">
              {[
                { rank: 1, name: 'ZeroCool', xp: 4200, avatar: '👾' },
                { rank: 2, name: 'CyberNinja', xp: 3900, avatar: '🥷' },
                { rank: 3, name: 'Phantom', xp: 3500, avatar: '👻' },
              ].map((u, i) => (
                <div key={u.rank} className={`flex items-center gap-4 px-4 py-2 rounded-xl bg-[#101c11]/60 border border-cyan-400/20 shadow-sm ${i === 0 ? 'ring-2 ring-yellow-400/60' : ''}`}>
                  <div className="flex items-center gap-2">
                    <span className={`text-2xl md:text-3xl ${i === 0 ? 'animate-bounce-slow' : ''}`}>{u.avatar}</span>
                    <span className="text-lg md:text-xl font-bold text-cyan-200 font-mono">{u.name}</span>
                  </div>
                  <div className="flex-1"></div>
                  <div className="flex items-center gap-2">
                    {u.rank === 1 && <span className="text-yellow-400 text-xl">🥇</span>}
                    {u.rank === 2 && <span className="text-gray-300 text-xl">🥈</span>}
                    {u.rank === 3 && <span className="text-orange-400 text-xl">🥉</span>}
                    <span className="text-cyan-400 font-mono font-bold">{u.xp} XP</span>
                  </div>
                </div>
              ))}
            </div>
            {/* Current User Rank (mocked as 7th for demo) */}
            <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-gradient-to-r from-[#232b39]/80 to-[#181f2a]/80 border border-cyan-400/30 mt-2">
              <span className="text-lg md:text-xl font-bold text-cyan-400 font-mono">#7</span>
              <span className="text-2xl md:text-3xl">{currentProfile.type === 'avatar' ? currentProfile.emoji : (currentProfile.type === 'uploaded' ? <img src={currentProfile.src} alt="Me" className="w-8 h-8 rounded-full inline-block object-cover" /> : '👤')}</span>
              <span className="text-base md:text-lg font-bold text-white font-mono">{user?.name || 'You'}</span>
              <span className="ml-auto text-cyan-300 font-mono font-bold">{profileData.xp} XP</span>
              <span className="ml-2 px-2 py-1 rounded bg-cyan-400/20 text-cyan-300 text-xs font-mono border border-cyan-400/30">You</span>
            </div>
          </div>
          {/* User Activity Section (Spider Web) */}
          <div className="w-full max-w-xl bg-gradient-to-br from-[#181f2a] to-[#232b39] border border-purple-400/30 rounded-2xl p-6 mb-8 shadow-lg backdrop-blur-md">
            <div className="flex items-center gap-3 mb-4">
              <svg className="w-7 h-7 text-purple-400 animate-bounce-slow" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <circle cx="12" cy="12" r="10" strokeWidth="2" className="stroke-purple-400/60" />
                <path d="M12 2v20M2 12h20M4.2 4.2l15.6 15.6M19.8 4.2L4.2 19.8" strokeWidth="1" className="stroke-purple-400/30" />
              </svg>
              <span className="text-xl md:text-2xl font-bold text-purple-300 font-mono tracking-wide">Activity Web</span>
            </div>
            {/* Spider Web Radar Chart (SVG) */}
            <div className="flex flex-col md:flex-row items-center gap-6">
              <div className="flex-1 flex justify-center">
                {/* Radar chart SVG (mocked real values) */}
                <svg width="220" height="220" viewBox="0 0 220 220" className="drop-shadow-[0_0_16px_#a259ff]">
                  {/* Web grid */}
                  {[1,2,3,4,5].map((lvl) => (
                    <polygon
                      key={lvl}
                      points={getRadarPolygonPoints(110, 110, lvl * 32, 6)}
                      fill="none"
                      stroke="#a259ff22"
                      strokeWidth="1"
                    />
                  ))}
                  {/* Axes */}
                  {Array.from({length: 6}).map((_, i) => (
                    <line
                      key={i}
                      x1="110" y1="110"
                      x2={110 + 100 * Math.sin((i * Math.PI * 2) / 6)}
                      y2={110 - 100 * Math.cos((i * Math.PI * 2) / 6)}
                      stroke="#a259ff44"
                      strokeWidth="1"
                    />
                  ))}
                  {/* User activity polygon (real values, normalized to 0-100) */}
                  <polygon
                    points={getRadarPolygonPointsFromValues([
                      activityData.courses,
                      activityData.labs,
                      activityData.games,
                      activityData.feedback,
                      activityData.gifts,
                      activityData.certificates
                    ], 110, 110, 100)}
                    fill="#a259ff55"
                    stroke="#a259ff"
                    strokeWidth="2"
                  />
                </svg>
              </div>
              {/* Activity Labels and Values */}
              <div className="flex-1 grid grid-cols-2 gap-3 text-sm text-gray-300 font-mono">
                <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-cyan-400"></span> Courses: <span className="text-cyan-400 font-bold">{activityData.courses}</span></div>
                <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-green-400"></span> Labs: <span className="text-green-400 font-bold">{activityData.labs}</span></div>
                <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-yellow-400"></span> Games: <span className="text-yellow-400 font-bold">{activityData.games}</span></div>
                <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-pink-400"></span> Feedback: <span className="text-pink-400 font-bold">{activityData.feedback}</span></div>
                <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-purple-400"></span> Gifts: <span className="text-purple-400 font-bold">{activityData.gifts}</span></div>
                <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-orange-400"></span> Certificates: <span className="text-orange-400 font-bold">{activityData.certificates}</span></div>
              </div>
            </div>
          </div>
          {/* Add more main profile content here if needed */}
        </div>
      </div>

      {/* Edit Profile Modal */}
      {editProfileOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-[#232b39] rounded-2xl border-2 border-[#80FF00] shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden animate-fadeIn">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 md:p-6 border-b border-[#80FF00]/30">
              <div className="text-xl md:text-2xl font-bold text-[#80FF00] flex items-center gap-2">
                <Edit3 className="w-5 h-5 md:w-6 md:h-6" /> Edit Profile Picture
                  </div>
              <button 
                className="text-gray-400 hover:text-white text-xl md:text-2xl transition-colors duration-200 hover:scale-110" 
                onClick={() => setEditProfileOpen(false)}
              >
                &times;
              </button>
                      </div>
            
            {/* Scrollable Content */}
            <div className="overflow-y-auto max-h-[calc(90vh-140px)] p-4 md:p-6">
              <div className="flex flex-col md:flex-row gap-6">
                {/* Left Side - Avatar Selection */}
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                    <span className="w-2 h-2 bg-[#80FF00] rounded-full animate-pulse"></span>
                    Choose Avatar
                  </h3>
                  <div className="grid grid-cols-4 gap-3 max-h-48 overflow-y-auto p-2 bg-[#181f2a]/30 rounded-lg scrollbar-thin scrollbar-thumb-[#80FF00]/50 scrollbar-track-transparent">
                    {displayedAvatars.map((avatar) => (
                      <button
                        key={avatar.id}
                        onClick={() => handleAvatarSelect(avatar)}
                        className={`w-12 h-12 md:w-16 md:h-16 rounded-xl bg-[#181f2a] border-2 flex items-center justify-center text-2xl md:text-3xl transition-all duration-300 group hover:shadow-lg ${
                          selectedAvatar?.id === avatar.id 
                            ? 'border-[#80FF00] scale-110 shadow-lg shadow-[#80FF00]/50 animate-pulse' 
                            : 'border-gray-600 hover:border-[#80FF00] hover:scale-105'
                        }`}
                        title={avatar.name}
                      >
                        <span className={`transition-all duration-300 ${
                          selectedAvatar?.id === avatar.id ? 'scale-125 animate-bounce' : 'group-hover:scale-110'
                        }`}>{avatar.image}</span>
                      </button>
                    ))}
                  </div>
                  
                  {/* Show More/Less Button */}
                  {AVATARS.length > 8 && (
                    <button
                      onClick={() => setShowAllAvatars(!showAllAvatars)}
                      className="mt-3 w-full px-4 py-2 bg-gradient-to-r from-[#80FF00]/20 to-cyan-400/20 border border-[#80FF00]/30 rounded-lg hover:from-[#80FF00]/30 hover:to-cyan-400/30 transition-all duration-200 text-[#80FF00] font-mono text-sm"
                    >
                      {showAllAvatars ? 'Show Less' : `Show More (${AVATARS.length - 8} more)`}
                    </button>
                  )}
                  
                  <p className="text-xs text-gray-500 mt-2 text-center">Click any avatar to select</p>
                </div>

                {/* Right Side - Custom Image Upload */}
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                    <span className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse"></span>
                    Upload Custom Image
                  </h3>
                  <div className="border-2 border-dashed border-gray-600 rounded-lg p-4 text-center hover:border-[#80FF00] transition-all duration-300 group min-h-[200px] flex flex-col items-center justify-center">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleCustomImageUpload}
                      className="hidden"
                      id="custom-image-upload"
                    />
                    <label htmlFor="custom-image-upload" className="cursor-pointer">
                      <Upload className="w-8 h-8 md:w-12 md:h-12 text-gray-400 mx-auto mb-2 group-hover:text-[#80FF00] transition-colors duration-200" />
                      <p className="text-gray-400 group-hover:text-[#80FF00] text-sm transition-colors duration-200">Click to upload custom image</p>
                      <p className="text-gray-500 text-xs mt-1">Supports JPG, PNG, GIF</p>
                    </label>
                  </div>
                  {customImageFile && (
                    <div className="mt-2 text-sm text-green-400 flex items-center gap-2 animate-fadeIn">
                      <span className="animate-pulse">✓</span> {customImageFile.name} selected
                    </div>
                  )}
                  {customImagePreview && (
                    <div className="mt-3 flex justify-center animate-fadeIn">
                      <img 
                        src={customImagePreview} 
                        alt="Preview" 
                        className="w-16 h-16 md:w-20 md:h-20 rounded-lg object-cover border-2 border-[#80FF00]/50 shadow-lg"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 md:p-6 border-t border-[#80FF00]/30 bg-[#1a2230]/50">
              <div className="flex gap-3">
                <button
                  onClick={() => setEditProfileOpen(false)}
                  className="flex-1 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-all duration-200 hover:scale-105"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveProfile}
                  disabled={isUpdating}
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-[#80FF00] to-cyan-400 text-black font-semibold rounded-lg hover:from-[#80FF00]/90 hover:to-cyan-400/90 transition-all duration-200 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isUpdating ? (
                    <>
                      <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin"></div>
                      Saving...
                    </>
                  ) : (
                    'Save Changes'
                  )}
                </button>
                </div>
            </div>
                </div>
            </div>
      )}

      {/* XP Details Modal */}
      {xpModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
          <div className="bg-[#232b39] rounded-2xl border-2 border-purple-400 shadow-2xl w-full max-w-md mx-2 animate-fadeIn p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="text-2xl font-bold text-purple-300 flex items-center gap-2">
                <BarChart3 className="w-6 h-6 text-purple-400" /> XP Obtain History
              </div>
              <button className="text-gray-400 hover:text-white text-2xl" onClick={() => setXpModalOpen(false)}>&times;</button>
                      </div>
            <div className="space-y-3">
              {profileData.xpHistory && profileData.xpHistory.length > 0 ? (
                profileData.xpHistory.map((entry, idx) => (
                  <div key={idx} className="flex items-center justify-between bg-[#181f2a] border border-purple-400/30 rounded-lg px-4 py-2">
                      <div>
                      <div className="font-mono text-purple-200">{entry.source}</div>
                      <div className="text-xs text-gray-400">{entry.date}</div>
                    </div>
                    <div className="font-bold text-purple-300 font-mono">+{entry.amount} XP</div>
                  </div>
                ))
              ) : (
                <div className="text-gray-400 text-center">No XP history yet.</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserProfile;

// Add this to your global CSS (e.g., index.css or tailwind.css):
// @keyframes moveLine {
//   0% { transform: translateY(-100px); }
//   100% { transform: translateY(100vh); }
// }
// .animate-moveLine {
//   animation: moveLine 6s linear infinite;
// }

// Add to global CSS (e.g., index.css):
// @keyframes bounce-slow {
//   0%, 100% { transform: translateY(0); }
//   50% { transform: translateY(-12%); }
// }
// .animate-bounce-slow {
//   animation: bounce-slow 2.2s infinite cubic-bezier(0.4, 0, 0.6, 1);
// }
