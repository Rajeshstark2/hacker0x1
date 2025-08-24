import React, { useState, useEffect, useCallback } from 'react';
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
      <path d="M12 2L21 7V17L12 22L3 17V7L12 2Z" stroke="#4A7043" strokeWidth="2" fill="#2A2E33"/>
      <path d="M12 22V12" stroke="#4A7043" strokeWidth="2"/>
      <path d="M21 7L12 12L3 7" stroke="#4A7043" strokeWidth="2"/>
    </g>
    <defs>
      <filter id="glow" x="-10" y="-10" width="44" height="44" filterUnits="userSpaceOnUse">
        <feDropShadow dx="0" dy="0" stdDeviation="2" floodColor="#4A7043"/>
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

const isEmoji = (str) => {
  if (typeof str !== 'string') return false;

  // More comprehensive emoji regex that includes ZWJ sequences and various emoji ranges
  const emojiRegex = /(?:[\u{1F600}-\u{1F64F}]|[\u{1F300}-\u{1F5FF}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]|[\u{1F900}-\u{1F9FF}]|[\u{1F018}-\u{1F270}]|[\u{238C}-\u{2454}]|[\u{20D0}-\u{20FF}]|[\u{FE0F}]|[\u{200D}])+/u;

  // Also check if it's one of our known avatar emojis
  const isKnownAvatar = AVATARS.some(avatar => avatar.image === str);

  const result = emojiRegex.test(str) || isKnownAvatar;
  console.log(`isEmoji check for "${str}": ${result}`); // Debug log
  return result;
};

const UserProfile = () => {
  const { user, fetchWithAuth, setUser, refreshUserData, token } = useAuth();
  const [xpModalOpen, setXpModalOpen] = useState(false);
  const [profileData, setProfileData] = useState({
    cubes: 0,
    completedCourses: 0,
    certificates: 0,
    level: 1,
    xp: 0,
    xpForCurrentLevel: 0,
    xpForNextLevel: 100,
    xpInCurrentLevel: 0,
    xpNeededForNext: 100,
    xpHistory: []
  });
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [avatarSelectionOpen, setAvatarSelectionOpen] = useState(false);
  const [selectedAvatar, setSelectedAvatar] = useState(null);
  const [customImageFile, setCustomImageFile] = useState(null);
  const [customImagePreview, setCustomImagePreview] = useState(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [showAllAvatars, setShowAllAvatars] = useState(false);
  // Real stats and leaderboard state
  const [activityStats, setActivityStats] = useState({
    courses: 0, labs: 0, games: 0, feedback: 0, gifts: 0, certificates: 0
  });
  const [hackerLeaderboard, setHackerLeaderboard] = useState([]);
  const [userRank, setUserRank] = useState(null);
  const [recentAchievements, setRecentAchievements] = useState([]);

  // User activity data for spider web chart (real)
  const activityData = activityStats;

  // Refresh user data on component mount
  useEffect(() => {
    if (refreshUserData) {
      refreshUserData();
    }
  }, [refreshUserData]);

  // Refresh user data on component mount
  useEffect(() => {
    if (refreshUserData) {
      refreshUserData();
    }
  }, [refreshUserData]);

  // XP Calculation Functions
  const calculateLevelFromXP = (totalXP) => {
    if (totalXP < 100) return 1;

    let level = 1;
    let xpUsed = 0;
    let xpNeededForNextLevel = 100;

    while (xpUsed + xpNeededForNextLevel <= totalXP && level < 100) {
      xpUsed += xpNeededForNextLevel;
      level++;
      xpNeededForNextLevel = 100 + (level - 1) * 50;
    }

    return level;
  };

  const calculateTotalXPForLevel = (level) => {
    if (level <= 1) return 0;

    let totalXP = 0;
    for (let i = 1; i < level; i++) {
      totalXP += 100 + (i - 1) * 50;
    }

    return totalXP;
  };

  const calculateXPNeededForNextLevel = (currentLevel) => {
    return 100 + (currentLevel - 1) * 50;
  };

  const getLevelProgressData = (totalXP) => {
    const currentLevel = calculateLevelFromXP(totalXP);
    const xpForCurrentLevel = calculateTotalXPForLevel(currentLevel);
    const xpNeededForNextLevel = calculateXPNeededForNextLevel(currentLevel);
    const xpInCurrentLevel = totalXP - xpForCurrentLevel;
    const xpRemainingForNext = xpNeededForNextLevel - xpInCurrentLevel;
    const progressPercentage = (xpInCurrentLevel / xpNeededForNextLevel) * 100;

    return {
      currentLevel,
      nextLevel: currentLevel + 1,
      totalXP,
      xpForCurrentLevel,
      xpNeededForNextLevel,
      xpInCurrentLevel,
      xpRemainingForNext,
      progressPercentage: Math.min(100, Math.max(0, progressPercentage)),
      isMaxLevel: currentLevel >= 100
    };
  };

  // Function to refresh profile data (can be called when XP changes)
  const refreshProfileData = useCallback(() => {
    if (user) {
      const currentXP = user.xp || 0;
      const progressData = getLevelProgressData(currentXP);

      // Calculate completed courses from unlocked courses
      const completedCourses = user.unlockedCourses ? user.unlockedCourses.length : 0;

      setProfileData({
        cubes: user.cubes || 0,
        completedCourses: completedCourses,
        certificates: 0, // TODO: Fetch from certificates API
        level: progressData.currentLevel,
        xp: currentXP,
        xpForCurrentLevel: progressData.xpForCurrentLevel,
        xpForNextLevel: progressData.xpNeededForNextLevel,
        xpInCurrentLevel: progressData.xpInCurrentLevel,
        xpNeededForNext: progressData.xpNeededForNextLevel,
        xpRemainingForNext: progressData.xpRemainingForNext,
        progressPercentage: progressData.progressPercentage,
        xpHistory: [] // Will be fetched separately
      });
      
      // Fetch XP history
      fetchXpHistory();
    }
  }, [user]);

  const fetchXpHistory = async () => {
    if (!user?._id || !token) return;
    
    try {
      const response = await fetch(`/api/progress/xp-history/${user._id}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setProfileData(prev => ({
          ...prev,
          xpHistory: data.transactions || []
        }));
      }
    } catch (error) {
      console.error('Error fetching XP history:', error);
    }
  };

  // Calculate real user data
  useEffect(() => {
    refreshProfileData();
  }, [refreshProfileData, user?.xp, user?.cubes, user?.unlockedCourses]);

  // Debug: Monitor user changes
  useEffect(() => {
    console.log('User object changed:', user);
    if (user?.profileImage) {
      console.log('User has profileImage:', user.profileImage);
    } else {
      console.log('User has no profileImage');

      // Try to restore from backup
      const backupImage = localStorage.getItem('userProfileImage');
      if (backupImage && user) {
        console.log('Restoring profile image from backup:', backupImage);
        const updatedUser = { ...user, profileImage: backupImage };
        setUser(updatedUser);
        localStorage.setItem('user', JSON.stringify(updatedUser));
      }
    }
  }, [user, setUser]);

  // Fetch real activity stats and leaderboard
  useEffect(() => {
    if (!user || !token) return;
    // Activity Web: get stats from backend
    const fetchActivityStats = async () => {
      try {
        // Courses, modules, completion, etc
        const res1 = await fetchWithAuth(`/api/progress/user/${user._id}/stats`);
        const stats1 = res1.ok ? await res1.json() : {};
        // Games completed
        let gamesCompleted = 0;
        try {
          const resGames = await fetchWithAuth('/api/games/user/completed');
          if (resGames.ok) {
            const data = await resGames.json();
            gamesCompleted = Array.isArray(data) ? data.filter(g => g.isCompleted).length : 0;
          }
        } catch {}
        // Gifts claimed
        let giftsClaimed = 0;
        try {
          const resGifts = await fetchWithAuth('/api/gifts');
          if (resGifts.ok) {
            const data = await resGifts.json();
            giftsClaimed = Array.isArray(data) ? data.filter(g => g.claimed).length : 0;
          }
        } catch {}
        const unlockedCoursesCount = Array.isArray(user?.unlockedCourses) ? user.unlockedCourses.length : 0;
        const coursesCount = Math.max(stats1.totalCourses || 0, unlockedCoursesCount);
        setProfileData(prev => ({
          ...prev,
          completedCourses: coursesCount,
          labs: stats1.completedModules || 0
        }));
        setActivityStats(prev => ({
          ...prev,
          courses: coursesCount,
          labs: stats1.completedModules || 0,
          games: gamesCompleted,
          feedback: 0, // No backend endpoint for feedback
          gifts: giftsClaimed,
          certificates: profileData.certificates || 0
        }));
      } catch (err) { console.error('Error fetching activity stats', err); }
    };
    // Hacker Rank: leaderboard and user rank
    const fetchLeaderboard = async () => {
      try {
        const res = await fetchWithAuth('/api/users/leaderboard?by=xp&limit=3');
        setHackerLeaderboard(res.ok ? await res.json() : []);
        const res2 = await fetchWithAuth(`/api/users/${user._id}/rank`);
        setUserRank(res2.ok ? await res2.json() : null);
      } catch (err) { console.error('Error fetching leaderboard/rank', err); }
    };
    fetchActivityStats();
    fetchLeaderboard();
  }, [user, token, fetchWithAuth, profileData.certificates]);

  // Compute recent achievements from XP/cube history and progress
  useEffect(() => {
    // Example: first challenge, 5 challenges in 1 hour, 10 courses, etc
    const achievements = [];
    if (profileData.xpHistory && profileData.xpHistory.length > 0) {
      const firstEarn = profileData.xpHistory.find(x => x.type === 'earn');
      if (firstEarn) achievements.push({ title: 'First Blood', desc: 'Earned XP for the first time', date: new Date(firstEarn.timestamp).toLocaleDateString(), icon: '🩸' });
      const totalEarned = profileData.xpHistory.filter(x => x.type === 'earn').length;
      if (totalEarned >= 5) achievements.push({ title: 'Speed Demon', desc: 'Earned XP 5+ times', date: new Date(profileData.xpHistory[4].timestamp).toLocaleDateString(), icon: '⚡' });
    }
    if (activityStats.courses >= 10) achievements.push({ title: 'Knowledge Seeker', desc: 'Completed 10 courses', date: '', icon: '📚' });
    // Fallback: if user has any XP or completed courses, show at least one achievement
    if (achievements.length === 0 && (profileData.xp > 0 || activityStats.courses > 0)) {
      achievements.push({ title: 'Getting Started', desc: 'Began your learning journey!', date: '', icon: '🚀' });
    }
    setRecentAchievements(achievements);
  }, [profileData.xpHistory, activityStats.courses]);

  useEffect(() => {
    if (!user || !token) return;
    const fetchCertificates = async () => {
      try {
        const res = await fetchWithAuth(`/api/certificates/user/${user._id}`);
        const data = await res.json();
        setProfileData(prev => ({ ...prev, certificates: data.total || (data.certificates ? data.certificates.length : 0) }));
        setActivityStats(prev => ({ ...prev, certificates: data.total || (data.certificates ? data.certificates.length : 0) }));
      } catch (err) {
        console.error('Error fetching certificates', err);
      }
    };
    fetchCertificates();
  }, [user, token, fetchWithAuth]);

  const handleAvatarSelect = (avatar) => {
    setSelectedAvatar(avatar);
    setCustomImageFile(null);
    setCustomImagePreview(null);
    // Don't save immediately - wait for user to click "Save Changes"
  };

  const handleCustomImageUpload = async (event) => {
    const file = event.target.files[0];
    if (file) {
      setCustomImageFile(file);
      setSelectedAvatar(null);
      // Show preview immediately
      const reader = new FileReader();
      reader.onload = async (e) => {
        const dataUrl = e.target.result;
        setCustomImagePreview(dataUrl);
        // Persist to backend so others can see it in leaderboard
        try {
          const res = await fetchWithAuth(`/api/users/${user._id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ profileImage: dataUrl })
          });
          if (res.ok) {
            const { user: updated } = await res.json();
            const updatedUser = { ...(updated || user), profileImage: dataUrl };
            setUser(updatedUser);
            localStorage.setItem('user', JSON.stringify(updatedUser));
            localStorage.setItem('userProfileImage', dataUrl);
          }
        } catch (err) {
          console.error('Failed to persist profile image', err);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = async () => {
    setIsUpdating(true);
    try {
      let newProfileImage = user?.profileImage;
      if (selectedAvatar) {
        newProfileImage = selectedAvatar.image;
      } else if (customImagePreview) {
        newProfileImage = customImagePreview;
      }
      if (newProfileImage) {
        try {
          const res = await fetchWithAuth(`/api/users/${user._id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ profileImage: newProfileImage })
          });
          if (res.ok) {
            const { user: updated } = await res.json();
            const updatedUser = { ...(updated || user), profileImage: newProfileImage };
            setUser(updatedUser);
            localStorage.setItem('user', JSON.stringify(updatedUser));
            localStorage.setItem('userProfileImage', newProfileImage);
          }
        } catch (err) {
          console.error('Failed to save profile image to backend', err);
        }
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
    console.log('getProfileImage called with:', {
      customImagePreview,
      selectedAvatar,
      userProfileImage: user?.profileImage
    });

    if (customImagePreview) {
      console.log('Using custom image preview');
      return { type: 'custom', src: customImagePreview };
    }
    if (selectedAvatar) {
      console.log('Using selected avatar:', selectedAvatar.image);
      return { type: 'avatar', emoji: selectedAvatar.image };
    }
    if (user?.profileImage) {
      // First check if it's a valid image URL
      if (isValidImageUrl(user.profileImage)) {
        console.log('Using uploaded image URL');
        return { type: 'uploaded', src: user.profileImage };
      }

      // Then check if it's one of our known avatar emojis
      const knownAvatar = AVATARS.find(avatar => avatar.image === user.profileImage);
      if (knownAvatar) {
        console.log('Using known avatar emoji:', user.profileImage);
        return { type: 'avatar', emoji: user.profileImage };
      }

      // Fallback to general emoji check
      if (isEmoji(user.profileImage)) {
        console.log('Using general emoji:', user.profileImage);
        return { type: 'avatar', emoji: user.profileImage };
      }

      console.log('Profile image not recognized as URL or emoji:', user.profileImage);
    }

    // Check backup localStorage if user.profileImage is missing
    const backupImage = localStorage.getItem('userProfileImage');
    if (backupImage) {
      console.log('Using backup profile image:', backupImage);
      const knownAvatar = AVATARS.find(avatar => avatar.image === backupImage);
      if (knownAvatar || isEmoji(backupImage)) {
        return { type: 'avatar', emoji: backupImage };
      }
    }
    console.log('Using default avatar');
    return { type: 'default', emoji: '👤' };
  };

  const currentProfile = getProfileImage();
  const displayedAvatars = showAllAvatars ? AVATARS : AVATARS.slice(0, 8);

  // Add loading state check
  if (!user) {
    return (
      <div className="min-h-screen bg-[#1A1A1A] flex items-center justify-center">
        <div className="text-[#94fc13] text-xl font-mono">Loading profile...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#1A1A1A] relative overflow-x-hidden">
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
      <div className="relative z-20 flex justify-center w-full max-w-6xl mx-auto px-4 mb-8">
        <div className="inline-flex flex-wrap items-center gap-3 bg-gradient-to-r from-[#2C2C2C] to-[#1A1A1A] border border-cyber-green/30 rounded-2xl px-6 py-4 shadow-lg backdrop-blur-sm mx-auto">
          {/* User Cubes */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <CubeIcon size={24} className="text-cyber-green drop-shadow-[0_0_8px_#94fc13]" />
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-cyber-green rounded-full animate-pulse"></div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-cyber-green font-mono">{profileData.cubes}</div>
              <div className="text-xs text-gray-400 font-mono uppercase tracking-wider">Cubes</div>
            </div>
          </div>
          {/* Separator */}
          <div className="w-px h-8 bg-gradient-to-b from-transparent via-cyber-green/50 to-transparent"></div>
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
          <div className="w-px h-8 bg-gradient-to-b from-transparent via-cyber-green/50 to-transparent"></div>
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
          <div className="w-px h-8 bg-gradient-to-b from-transparent via-cyber-green/50 to-transparent"></div>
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
          <div className="w-px h-8 bg-gradient-to-b from-transparent via-cyber-green/50 to-transparent"></div>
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
          <div className="w-px h-8 bg-gradient-to-b from-transparent via-cyber-green/50 to-transparent"></div>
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
      {/* Main content: optimized layout using full horizontal space */}
      <div className="relative z-10 max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Left Sidebar - Profile Card */}
          <div className="lg:col-span-1">
            <div className="bg-gradient-to-b from-[#2C2C2C] to-[#1A1A1A] border border-cyber-green/30 rounded-2xl p-4 shadow-lg backdrop-blur-sm h-fit sticky top-24">
              {/* Profile Image Section */}
              <div className="flex flex-col items-center mb-4">
                <div className="relative group mb-4">
                  <div className="w-20 h-20 rounded-full bg-gradient-to-br from-cyber-green/20 to-cyber-green/10 border-2 border-cyber-green/50 flex items-center justify-center text-2xl overflow-hidden animate-pulse">
                    {currentProfile.type === 'custom' || currentProfile.type === 'uploaded' ? (
                      <img
                        src={currentProfile.src}
                        alt="Profile"
                        className="w-full h-full object-cover animate-fadeIn"
                      />
                    ) : (
                      <span className="text-4xl animate-bounce-slow">{currentProfile.emoji}</span>
                    )}
                  </div>
                  <button
                    onClick={() => setEditProfileOpen(true)}
                    className="absolute -bottom-1 -right-1 w-8 h-8 bg-gradient-to-r from-cyber-green to-cyber-green/80 rounded-full flex items-center justify-center text-black shadow-lg hover:scale-110 transition-transform duration-200 animate-bounce-slow"
                  >
                    <Edit3 size={16} />
                  </button>
                </div>
                {/* User Info */}
                <div className="text-center">
                  <h2 className="text-lg font-bold text-white font-identity-secondary mb-1">{user?.name || 'Anonymous'}</h2>
                  <p className="text-gray-400 text-sm font-mono">@{user?.username || 'user'}</p>
                  <p className="text-gray-500 text-xs mt-1">Joined {formatJoinedDate(user?.createdAt)}</p>
                </div>
              </div>
              {/* Quick Stats */}
              <div className="space-y-2 w-full">
                <div className="flex items-center justify-between bg-[#2C2C2C]/50 rounded-lg px-3 py-1">
                  <span className="text-gray-400 text-xs">Role</span>
                  <span className={`font-mono text-xs capitalize px-3 py-0.5 rounded-full font-bold shadow border-2
                    ${user?.role === 'admin' ? 'bg-cyber-green/80 border-cyber-green text-white' : 'bg-blue-900/80 border-blue-400 text-blue-300'}`}>{user?.role || 'student'}</span>
                </div>
                <div className="flex items-center justify-between bg-[#2C2C2C]/50 rounded-lg px-3 py-1">
                  <span className="text-gray-400 text-xs">Status</span>
                  <span className="text-cyber-green font-mono text-xs">{user?.isActive ? 'Active' : 'Inactive'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Main Content Area - 3 columns */}
          <div className="lg:col-span-3">
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {/* User Level Progress Section - Redesigned for Clarity */}
              <div className="bg-gradient-to-br from-[#2C2C2C] to-[#1A1A1A] border border-cyber-green/30 rounded-2xl p-6 shadow-lg backdrop-blur-md">
                <div className="flex items-center gap-3 mb-6">
                  <Trophy className="w-6 h-6 text-purple-400 drop-shadow-[0_0_8px_#a259ff]" />
                  <span className="text-lg font-bold text-purple-300 font-mono">Level Progress</span>
                </div>

                {/* Current Level Display */}
                <div className="text-center mb-6">
                  <div className="text-4xl font-bold text-purple-400 font-mono mb-2">
                    Level {profileData.level}
                  </div>
                  <div className="text-sm text-gray-400">
                    Current Level
                  </div>
                </div>

                {/* Progress Bar with Clear Labels */}
                <div className="mb-4">
                  <div className="flex justify-between text-sm text-gray-300 mb-2">
                    <span>Progress to Level {profileData.level + 1}</span>
                    <span className="text-cyber-green font-bold">
                      {Math.round(profileData.progressPercentage || 0)}%
                    </span>
                  </div>

                  <div className="w-full h-4 bg-[#2C2C2C] border border-cyber-green/20 rounded-full relative overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-cyber-green via-cyber-green/80 to-cyber-green/60 rounded-full shadow-lg transition-all duration-700"
                      style={{ width: `${profileData.progressPercentage || 0}%` }}
                    ></div>
                  </div>
                </div>

                {/* XP Information - Clear and Simple */}
                <div className="grid grid-cols-2 gap-4 text-center">
                  <div className="bg-[#1A1A1A] rounded-lg p-3">
                    <div className="text-lg font-bold text-cyber-green font-mono">
                      {(profileData.xpInCurrentLevel || 0).toLocaleString()}
                    </div>
                    <div className="text-xs text-gray-400">Current Level XP</div>
                  </div>

                  <div className="bg-[#1A1A1A] rounded-lg p-3">
                    <div className="text-lg font-bold text-cyan-400 font-mono">
                      {(profileData.xpRemainingForNext || 0).toLocaleString()}
                    </div>
                    <div className="text-xs text-gray-400">XP Needed</div>
                  </div>
                </div>

                {/* Total XP */}
                <div className="mt-4 text-center">
                  <div className="text-xs text-gray-400">
                    Total XP: <span className="text-cyber-green font-bold">{(profileData.xp || 0).toLocaleString()}</span>
                  </div>
                </div>
              </div>
              {/* Hacker Rank Section */}
              <div className="bg-gradient-to-br from-[#2C2C2C] to-[#1A1A1A] border border-cyber-green/30 rounded-2xl p-6 shadow-lg backdrop-blur-md">
                <div className="flex items-center gap-3 mb-4">
                  <svg className="w-6 h-6 text-cyber-green animate-bounce-slow" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 2l2.09 6.26L20 9.27l-5 3.64L16.18 21 12 17.27 7.82 21 9 12.91l-5-3.64 5.91-.01z" />
                  </svg>
                  <span className="text-lg font-bold text-cyber-green font-mono tracking-wide">Hacker Rank</span>
                </div>
                {/* Top 3 Users (real leaderboard) */}
                {hackerLeaderboard.map((u, i) => {
  let avatarContent;
  if (u.profileImage) {
    if (isValidImageUrl(u.profileImage)) {
      avatarContent = <img src={u.profileImage} alt={u.name || u.username} className="w-8 h-8 rounded-full object-cover border-2 border-cyber-green" />;
    } else if (isEmoji(u.profileImage)) {
      avatarContent = <span className="text-2xl">{u.profileImage}</span>;
    } else {
      avatarContent = <span className="text-2xl">👤</span>;
    }
  } else {
    avatarContent = <span className="text-2xl">👤</span>;
  }
  return (
    <div key={u._id || u.rank} className={`flex items-center gap-3 px-3 py-2 rounded-lg bg-[#2C2C2C]/60 border border-cyber-green/20 shadow-sm ${i === 0 ? 'ring-1 ring-yellow-400/60' : ''}`}>
      {avatarContent}
      <span className="text-sm font-bold text-white font-mono">{u.name || u.username}</span>
      {u.rank === 1 && <span className="text-yellow-400 text-sm">🥇</span>}
      {u.rank === 2 && <span className="text-gray-300 text-sm">🥈</span>}
      {u.rank === 3 && <span className="text-orange-400 text-sm">🥉</span>}
      <span className="text-cyber-green font-mono font-bold text-xs">{u.xp} XP</span>
    </div>
  );
})}
                {/* Current User Rank (real) */}
                {userRank && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gradient-to-r from-[#2C2C2C]/80 to-[#1A1A1A]/80 border border-cyber-green/30">
                    <span className="text-sm font-bold text-cyber-green font-mono">#{userRank.rank}</span>
                    <span className="text-lg">{currentProfile.type === 'avatar' ? currentProfile.emoji : (currentProfile.type === 'uploaded' ? <img src={currentProfile.src} alt="Me" className="w-6 h-6 rounded-full inline-block object-cover" /> : '👤')}</span>
                    <span className="text-sm font-bold text-white font-mono">{user?.name || 'You'}</span>
                    <span className="ml-auto text-cyber-green font-mono font-bold text-xs">{profileData.xp} XP</span>
                    <span className="px-2 py-0.5 rounded bg-cyber-green/20 text-cyber-green text-xs font-mono border border-cyber-green/30">You</span>
                  </div>
                )}
              </div>
              {/* User Activity Section (Spider Web) - Full Width */}
              <div className="xl:col-span-2 bg-gradient-to-br from-[#2C2C2C] to-[#1A1A1A] border border-cyber-green/30 rounded-2xl p-6 shadow-lg backdrop-blur-md">
                <div className="flex items-center gap-3 mb-4">
                  <svg className="w-6 h-6 text-cyber-green animate-bounce-slow" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <circle cx="12" cy="12" r="10" strokeWidth="2" className="stroke-cyber-green/60" />
                    <path d="M12 2v20M2 12h20M4.2 4.2l15.6 15.6M19.8 4.2L4.2 19.8" strokeWidth="1" className="stroke-cyber-green/30" />
                  </svg>
                  <span className="text-lg font-bold text-cyber-green font-mono tracking-wide">Activity Web</span>
                </div>
                {/* Spider Web Radar Chart (SVG) */}
                <div className="flex flex-col lg:flex-row items-center gap-6">
                  <div className="flex-1 flex justify-center">
                    {/* Radar chart SVG (mocked real values) */}
                    <svg width="200" height="200" viewBox="0 0 200 200" className="drop-shadow-[0_0_16px_#94fc13]">
                      {/* Web grid */}
                      {[1,2,3,4,5].map((lvl) => (
                        <polygon
                          key={lvl}
                          points={getRadarPolygonPoints(100, 100, lvl * 28, 6)}
                          fill="none"
                          stroke="#94fc1322"
                          strokeWidth="1"
                        />
                      ))}
                      {/* Axes */}
                      {Array.from({length: 6}).map((_, i) => (
                        <line
                          key={i}
                          x1="100" y1="100"
                          x2={100 + 90 * Math.sin((i * Math.PI * 2) / 6)}
                          y2={100 - 90 * Math.cos((i * Math.PI * 2) / 6)}
                          stroke="#94fc1344"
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
                        ], 100, 100, 90)}
                        fill="#94fc1355"
                        stroke="#94fc13"
                        strokeWidth="2"
                      />
                    </svg>
                  </div>
                  {/* Activity Labels and Values */}
                  <div className="flex-1 grid grid-cols-2 gap-3 text-sm text-gray-300 font-mono">
                    <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-cyber-green"></span> Courses: <span className="text-cyber-green font-bold">{activityData.courses}</span></div>
                    <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-blue-400"></span> Labs: <span className="text-blue-400 font-bold">{activityData.labs}</span></div>
                    <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-yellow-400"></span> Games: <span className="text-yellow-400 font-bold">{activityData.games}</span></div>
                    <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-pink-400"></span> Feedback: <span className="text-pink-400 font-bold">{activityData.feedback}</span></div>
                    <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-purple-400"></span> Gifts: <span className="text-purple-400 font-bold">{activityData.gifts}</span></div>
                    <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-orange-400"></span> Certificates: <span className="text-orange-400 font-bold">{activityData.certificates}</span></div>
                  </div>
                </div>
              </div>

              {/* Recent Achievements (real) */}
              <div className="bg-gradient-to-br from-[#2C2C2C] to-[#1A1A1A] border border-cyber-green/30 rounded-2xl p-6 shadow-lg backdrop-blur-md">
                <div className="flex items-center gap-3 mb-4">
                  <Trophy className="w-6 h-6 text-yellow-400 animate-bounce-slow" />
                  <span className="text-lg font-bold text-yellow-400 font-mono">Recent Achievements</span>
                </div>
                <div className="space-y-3">
                  {recentAchievements.length === 0 ? (
                    <div className="text-gray-400 text-center">No achievements yet.</div>
                  ) : recentAchievements.map((achievement, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 bg-[#2C2C2C]/50 rounded-lg border border-cyber-green/10">
                      <span className="text-2xl">{achievement.icon}</span>
                      <div className="flex-1">
                        <div className="text-sm font-bold text-white font-mono">{achievement.title}</div>
                        <div className="text-xs text-gray-400">{achievement.desc}</div>
                      </div>
                      <div className="text-xs text-gray-500 font-mono">{achievement.date}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quick Stats */}
              <div className="bg-gradient-to-br from-[#2C2C2C] to-[#1A1A1A] border border-cyber-green/30 rounded-2xl p-6 shadow-lg backdrop-blur-md">
                <div className="flex items-center gap-3 mb-4">
                  <svg className="w-6 h-6 text-cyan-400 animate-bounce-slow" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                  <span className="text-lg font-bold text-cyan-400 font-mono">Quick Stats</span>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-3 bg-[#2C2C2C]/50 rounded-lg">
                    <div className="text-2xl font-bold text-cyber-green font-mono">{profileData.cubes}</div>
                    <div className="text-xs text-gray-400 font-mono">Total Cubes</div>
                  </div>
                  <div className="text-center p-3 bg-[#2C2C2C]/50 rounded-lg">
                    <div className="text-2xl font-bold text-purple-400 font-mono">{profileData.completedCourses}</div>
                    <div className="text-xs text-gray-400 font-mono">Courses</div>
                  </div>
                  <div className="text-center p-3 bg-[#2C2C2C]/50 rounded-lg">
                    <div className="text-2xl font-bold text-yellow-400 font-mono">{activityStats.games}</div>
                    <div className="text-xs text-gray-400 font-mono">Games</div>
                  </div>
                  <div className="text-center p-3 bg-[#2C2C2C]/50 rounded-lg">
                    <div className="text-2xl font-bold text-orange-400 font-mono">{activityStats.gifts}</div>
                    <div className="text-xs text-gray-400 font-mono">Gifts</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Profile Modal */}
      {editProfileOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-gradient-to-br from-[#2C2C2C] to-[#1A1A1A] rounded-2xl border-2 border-cyber-green/50 shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden animate-fadeIn">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 md:p-6 border-b border-cyber-green/30">
              <div className="text-xl md:text-2xl font-bold text-cyber-green flex items-center gap-2 font-mono">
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
                  <h3 className="text-lg font-semibold text-cyber-green mb-3 flex items-center gap-2 font-mono">
                    <span className="w-2 h-2 bg-cyber-green rounded-full animate-pulse"></span>
                    Choose Avatar
                  </h3>
                  <div className="grid grid-cols-4 gap-3 max-h-48 overflow-y-auto p-2 bg-[#1A1A1A]/30 rounded-lg scrollbar-thin scrollbar-thumb-cyber-green/50 scrollbar-track-transparent">
                    {AVATARS.map((avatar) => (
                      <button
                        key={avatar.id}
                        onClick={() => handleAvatarSelect(avatar)}
                        className={`w-12 h-12 md:w-16 md:h-16 rounded-xl bg-[#2C2C2C] border-2 flex items-center justify-center text-2xl md:text-3xl transition-all duration-300 group hover:shadow-lg ${
                          selectedAvatar?.id === avatar.id
                            ? 'border-cyber-green scale-110 shadow-lg shadow-cyber-green/50 animate-pulse'
                            : 'border-gray-600 hover:border-cyber-green hover:scale-105'
                        }`}
                        title={avatar.name}
                      >
                        <span className={`transition-all duration-300 ${
                          selectedAvatar?.id === avatar.id ? 'scale-125 animate-bounce' : 'group-hover:scale-110'
                        }`}>{avatar.image}</span>
                      </button>
                    ))}
                  </div>

                  
                  <p className="text-xs text-gray-500 mt-2 text-center">Click any avatar to select</p>
                </div>

                {/* Right Side - Custom Image Upload */}
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-cyber-green mb-3 flex items-center gap-2 font-mono">
                    <span className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse"></span>
                    Upload Custom Image
                  </h3>
                  <div className="border-2 border-dashed border-gray-600 rounded-lg p-4 text-center hover:border-cyber-green transition-all duration-300 group min-h-[200px] flex flex-col items-center justify-center">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleCustomImageUpload}
                      className="hidden"
                      id="custom-image-upload"
                    />
                    <label htmlFor="custom-image-upload" className="cursor-pointer">
                      <Upload className="w-8 h-8 md:w-12 md:h-12 text-gray-400 mx-auto mb-2 group-hover:text-cyber-green transition-colors duration-200" />
                      <p className="text-gray-400 group-hover:text-cyber-green text-sm transition-colors duration-200">Click to upload custom image</p>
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
                        className="w-16 h-16 md:w-20 md:h-20 rounded-lg object-cover border-2 border-cyber-green/50 shadow-lg"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 md:p-6 border-t border-cyber-green/30 bg-[#2C2C2C]/50">
              <div className="flex gap-3">
                <button
                  onClick={() => setEditProfileOpen(false)}
                  className="flex-1 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-all duration-200 hover:scale-105 font-mono"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveProfile}
                  disabled={isUpdating}
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-cyber-green to-cyan-400 text-black font-bold rounded-lg hover:from-cyber-green/90 hover:to-cyan-400/90 transition-all duration-200 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 font-mono"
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
          <div className="bg-[#2A2E33] rounded-2xl border-2 border-[#5B8A56] shadow-2xl w-full max-w-md mx-2 animate-fadeIn p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="text-2xl font-bold text-purple-300 flex items-center gap-2">
                <BarChart3 className="w-6 h-6 text-purple-400" /> XP Obtain History
              </div>
              <button className="text-gray-400 hover:text-white text-2xl" onClick={() => setXpModalOpen(false)}>&times;</button>
                      </div>
            <div className="space-y-3">
              {profileData.xpHistory && profileData.xpHistory.length > 0 ? (
                profileData.xpHistory.map((transaction, idx) => (
                  <div key={idx} className="flex items-center justify-between bg-[#1A1A1A] border border-[#5B8A56]/30 rounded-lg px-4 py-2">
                    <div>
                      <div className="font-mono text-purple-200">{transaction.description}</div>
                      <div className="text-xs text-gray-400">
                        {new Date(transaction.timestamp).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </div>
                    </div>
                    <div className={`font-bold font-mono ${
                      transaction.type === 'earn' ? 'text-green-400' : 
                      transaction.type === 'spend' ? 'text-red-400' : 
                      'text-purple-300'
                    }`}>
                      {transaction.type === 'earn' ? '+' : '-'}{transaction.amount} XP
                    </div>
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
