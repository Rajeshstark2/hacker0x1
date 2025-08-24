import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

import { Zap, User, Mail, Key, Edit3, CheckCircle, XCircle, Loader2, Eye, EyeOff, Shield } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { motion } from 'framer-motion';
import { auth } from '@/lib/firebase';
import { updatePassword, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';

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

const Settings = () => {
  const { user, fetchWithAuth, refreshUserData, setUser } = useAuth();
  const { toast } = useToast();
  const [profile, setProfile] = useState({
    name: user?.name || '',
    username: user?.username || '',
  });
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [usernameStatus, setUsernameStatus] = useState<'idle'|'checking'|'taken'|'available'>('idle');

  const [passwords, setPasswords] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [showPasswords, setShowPasswords] = useState({
    oldPassword: false,
    newPassword: false,
    confirmPassword: false,
  });

  // Username uniqueness check
  const checkUsername = async (username: string) => {
    if (!username || username === user?.username) {
      setUsernameStatus('idle');
      return;
    }
    setUsernameStatus('checking');
    try {
      const res = await fetch(`/api/users/check-username?username=${encodeURIComponent(username)}`);
      const data = await res.json();
      if (res.ok && data.available) {
        setUsernameStatus('available');
      } else {
        setUsernameStatus('taken');
      }
    } catch {
      setUsernameStatus('idle');
    }
  };

  // Handle profile change
  const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setProfile(prev => ({ ...prev, [name]: value }));
    if (name === 'username') {
      checkUsername(value);
    }
  };

  // Save profile
  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileLoading(true);
    setProfileError('');
    setProfileSuccess(false);
    try {
      const res = await fetchWithAuth('/api/users/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: profile.name, username: profile.username })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to update profile');
      setProfileSuccess(true);
      setUser((prev: any) => prev ? { ...prev, name: profile.name, username: profile.username } : prev);
      await refreshUserData();
      toast({ title: 'Profile updated', description: 'Your profile info was updated successfully.' });
    } catch (err: any) {
      setProfileError(err.message);
      toast({ title: 'Update failed', description: err.message, variant: 'destructive' });
    } finally {
      setProfileLoading(false);
      setTimeout(() => setProfileSuccess(false), 2000);
    }
  };

  // Handle password change
  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setPasswords(prev => ({ ...prev, [name]: value }));
  };

  // Password strength checker
  const getPasswordStrength = (password: string) => {
    if (!password) return { strength: 0, color: 'text-gray-400', text: '' };
    
    let strength = 0;
    if (password.length >= 6) strength++;
    if (password.length >= 8) strength++;
    if (/[a-z]/.test(password)) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++;

    const colors = ['text-red-400', 'text-orange-400', 'text-yellow-400', 'text-blue-400', 'text-green-400', 'text-green-500'];
    const texts = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong', 'Very Strong'];
    
    return {
      strength: Math.min(strength, 5),
      color: colors[Math.min(strength, 5)],
      text: texts[Math.min(strength, 5)]
    };
  };

  const togglePasswordVisibility = (field: keyof typeof showPasswords) => {
    setShowPasswords(prev => ({ ...prev, [field]: !prev[field] }));
  };

  // Save password
  const handlePasswordSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordLoading(true);
    setPasswordError('');
    setPasswordSuccess(false);
    
    if (passwords.newPassword !== passwords.confirmPassword) {
      setPasswordError('Passwords do not match');
      setPasswordLoading(false);
      return;
    }
    if (passwords.newPassword.length < 6) {
      setPasswordError('Password must be at least 6 characters');
      setPasswordLoading(false);
      return;
    }

    try {
      const currentUser = auth.currentUser;
      if (!currentUser || !currentUser.email) {
        throw new Error('No authenticated user found');
      }

      // Re-authenticate user before password change
      const credential = EmailAuthProvider.credential(currentUser.email, passwords.oldPassword);
      await reauthenticateWithCredential(currentUser, credential);

      // Update password
      await updatePassword(currentUser, passwords.newPassword);

      setPasswordSuccess(true);
      toast({ 
        title: 'Password Changed Successfully', 
        description: 'Your password has been updated. Please use your new password for future logins.' 
      });
      setPasswords({ oldPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err: any) {
      console.error('Password change error:', err);
      
      // Handle specific Firebase errors
      if (err.code === 'auth/wrong-password') {
        setPasswordError('Current password is incorrect');
      } else if (err.code === 'auth/weak-password') {
        setPasswordError('New password is too weak. Please use a stronger password.');
      } else if (err.code === 'auth/requires-recent-login') {
        setPasswordError('For security reasons, please log out and log back in before changing your password.');
      } else if (err.code === 'auth/too-many-requests') {
        setPasswordError('Too many attempts. Please try again later.');
      } else {
        setPasswordError(err.message || 'Failed to change password. Please try again.');
      }
      
      toast({ 
        title: 'Password Change Failed', 
        description: err.message || 'Failed to change password', 
        variant: 'destructive' 
      });
    } finally {
      setPasswordLoading(false);
      setTimeout(() => setPasswordSuccess(false), 2000);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-blue-900 to-indigo-900">
        <Card className="max-w-lg mx-auto bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border-0 shadow-2xl">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold text-primary">Settings</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 dark:text-gray-300 mb-6">Please log in to access your settings.</p>
            <Button>Login</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-indigo-900 py-12 px-2 md:px-0 flex items-center justify-center">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="w-full max-w-4xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Profile Card - Left */}
          <Card className="glass-card border border-primary/30 rounded-xl shadow-2xl backdrop-blur-xl">
            <CardHeader className="flex flex-row items-center gap-3">
              <User className="w-7 h-7 text-primary" />
              <CardTitle className="text-xl font-bold text-primary font-iceland">Profile</CardTitle>
              {profileSuccess && <CheckCircle className="w-5 h-5 text-green-400 ml-2 animate-bounce" />}
              {profileError && <XCircle className="w-5 h-5 text-red-400 ml-2 animate-shake" />}
            </CardHeader>
            <CardContent>
              <form onSubmit={handleProfileSave} className="space-y-5">
                <div>
                  <label className="block text-accent font-mono text-sm mb-1 flex items-center gap-2"><Edit3 className="w-4 h-4" /> Name</label>
                  <Input name="name" value={profile.name} onChange={handleProfileChange} className="bg-black/50 border-primary/50 text-primary font-mono" required />
                </div>
                <div>
                  <label className="block text-accent font-mono text-sm mb-1 flex items-center gap-2"><User className="w-4 h-4" /> Username</label>
                  <Input name="username" value={profile.username} onChange={handleProfileChange} className={`bg-black/50 border-primary/50 text-primary font-mono ${usernameStatus === 'taken' ? 'border-red-500' : usernameStatus === 'available' ? 'border-green-500' : ''}`} required />
                  {usernameStatus === 'checking' && <span className="text-xs text-blue-400 font-mono">Checking username...</span>}
                  {usernameStatus === 'taken' && <span className="text-xs text-red-400 font-mono">Username is taken</span>}
                  {usernameStatus === 'available' && <span className="text-xs text-green-400 font-mono">Username is available</span>}
                </div>
                <div>
                  <label className="block text-accent font-mono text-sm mb-1 flex items-center gap-2"><Mail className="w-4 h-4" /> Email</label>
                  <Input value={user.email} disabled className="bg-black/30 border-primary/20 text-primary font-mono opacity-70" />
                </div>
                <div className="flex items-center gap-4 mt-4">
                  <Badge className="bg-primary/20 border border-primary text-primary font-mono flex items-center gap-1"><CubeIcon className="w-4 h-4 mr-1" /> {user.cubes} Cubes</Badge>
                  <Badge className="bg-secondary/20 border border-secondary text-secondary font-mono flex items-center gap-1"><Zap className="w-4 h-4 mr-1" /> {user.xp || 0} XP</Badge>
                </div>
                <div className="flex gap-3 mt-6">
                  <Button type="submit" disabled={profileLoading || usernameStatus === 'taken'} className="bg-primary text-black font-mono font-bold px-6 py-2">
                    {profileLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : 'Save Changes'}
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setProfile({ name: user.name, username: user.username })} disabled={profileLoading} className="font-mono px-6 py-2">Cancel</Button>
                </div>
                {profileError && <div className="text-red-400 font-mono text-xs mt-2">{profileError}</div>}
              </form>
            </CardContent>
          </Card>
          {/* Password Card - Right */}
          <Card className="glass-card border border-secondary/30 rounded-xl shadow-2xl backdrop-blur-xl">
            <CardHeader className="flex flex-row items-center gap-3">
              <Key className="w-7 h-7 text-secondary" />
              <CardTitle className="text-xl font-bold text-secondary font-iceland">Change Password</CardTitle>
              {passwordSuccess && <CheckCircle className="w-5 h-5 text-green-400 ml-2 animate-bounce" />}
              {passwordError && <XCircle className="w-5 h-5 text-red-400 ml-2 animate-shake" />}
            </CardHeader>
            <CardContent>
              <div className="mb-4 p-3 bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-blue-500/30 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Shield className="w-4 h-4 text-blue-400" />
                  <span className="text-blue-400 font-mono text-xs font-bold">SECURITY NOTICE</span>
                </div>
                <p className="text-blue-300 text-xs font-mono">
                  Password changes are handled securely through Firebase Authentication. 
                  You'll need to re-enter your current password for verification.
                </p>
              </div>
              <form onSubmit={handlePasswordSave} className="space-y-5">
                <div>
                  <label className="block text-accent font-mono text-sm mb-1 flex items-center gap-2"><Key className="w-4 h-4" /> Current Password</label>
                  <div className="relative">
                    <Input 
                      name="oldPassword" 
                      type={showPasswords.oldPassword ? "text" : "password"} 
                      value={passwords.oldPassword} 
                      onChange={handlePasswordChange} 
                      className="bg-black/50 border-secondary/50 text-secondary font-mono pr-10" 
                      required 
                    />
                    <button
                      type="button"
                      onClick={() => togglePasswordVisibility('oldPassword')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-secondary transition-colors"
                    >
                      {showPasswords.oldPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-accent font-mono text-sm mb-1 flex items-center gap-2"><Key className="w-4 h-4" /> New Password</label>
                  <div className="relative">
                    <Input 
                      name="newPassword" 
                      type={showPasswords.newPassword ? "text" : "password"} 
                      value={passwords.newPassword} 
                      onChange={handlePasswordChange} 
                      className="bg-black/50 border-secondary/50 text-secondary font-mono pr-10" 
                      required 
                    />
                    <button
                      type="button"
                      onClick={() => togglePasswordVisibility('newPassword')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-secondary transition-colors"
                    >
                      {showPasswords.newPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {passwords.newPassword && (
                    <div className="mt-2">
                      <div className="flex items-center gap-2 mb-1">
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((level) => {
                            const strength = getPasswordStrength(passwords.newPassword);
                            return (
                              <div
                                key={level}
                                className={`h-1 w-8 rounded-full ${
                                  level <= strength.strength 
                                    ? strength.color.replace('text-', 'bg-').replace('-400', '-500').replace('-500', '-600')
                                    : 'bg-gray-600'
                                }`}
                              />
                            );
                          })}
                        </div>
                        <span className={`text-xs font-mono ${getPasswordStrength(passwords.newPassword).color}`}>
                          {getPasswordStrength(passwords.newPassword).text}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-accent font-mono text-sm mb-1 flex items-center gap-2"><Key className="w-4 h-4" /> Confirm New Password</label>
                  <div className="relative">
                    <Input 
                      name="confirmPassword" 
                      type={showPasswords.confirmPassword ? "text" : "password"} 
                      value={passwords.confirmPassword} 
                      onChange={handlePasswordChange} 
                      className={`bg-black/50 border-secondary/50 text-secondary font-mono pr-10 ${
                        passwords.confirmPassword && passwords.newPassword !== passwords.confirmPassword 
                          ? 'border-red-500' 
                          : passwords.confirmPassword && passwords.newPassword === passwords.confirmPassword 
                            ? 'border-green-500' 
                            : ''
                      }`} 
                      required 
                    />
                    <button
                      type="button"
                      onClick={() => togglePasswordVisibility('confirmPassword')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-secondary transition-colors"
                    >
                      {showPasswords.confirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {passwords.confirmPassword && (
                    <div className="text-xs font-mono mt-1">
                      {passwords.newPassword === passwords.confirmPassword ? (
                        <span className="text-green-400">✓ Passwords match</span>
                      ) : (
                        <span className="text-red-400">✗ Passwords do not match</span>
                      )}
                    </div>
                  )}
                </div>
                <div className="flex gap-3 mt-6">
                  <Button 
                    type="submit" 
                    disabled={passwordLoading || passwords.newPassword !== passwords.confirmPassword || getPasswordStrength(passwords.newPassword).strength < 2} 
                    className="bg-secondary text-black font-mono font-bold px-6 py-2"
                  >
                    {passwordLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : 'Change Password'}
                  </Button>
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => {
                      setPasswords({ oldPassword: '', newPassword: '', confirmPassword: '' });
                      setShowPasswords({ oldPassword: false, newPassword: false, confirmPassword: false });
                    }} 
                    disabled={passwordLoading} 
                    className="font-mono px-6 py-2"
                  >
                    Cancel
                  </Button>
                </div>
                {passwordError && <div className="text-red-400 font-mono text-xs mt-2">{passwordError}</div>}
              </form>
            </CardContent>
          </Card>
        </div>
      </motion.div>
    </div>
  );
};

export default Settings; 