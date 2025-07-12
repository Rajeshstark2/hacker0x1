import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { auth } from '@/lib/firebase';
import { verifyPasswordResetCode, confirmPasswordReset, applyActionCode } from 'firebase/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Key, ShieldCheck, Loader2, XCircle, Eye, EyeOff } from 'lucide-react';

export default function AuthAction() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [mode, setMode] = useState<'reset' | 'verify' | null>(null);
  const [status, setStatus] = useState<'loading' | 'success' | 'error' | 'form'>('loading');
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState({
    newPassword: false,
    confirmPassword: false,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const oobCode = params.get('oobCode');
  const actionMode = params.get('mode');

  useEffect(() => {
    if (!oobCode) {
      setError('Invalid link.');
      setStatus('error');
      return;
    }

    // Determine action type
    if (actionMode === 'resetPassword') {
      setMode('reset');
      handlePasswordReset();
    } else if (actionMode === 'verifyEmail') {
      setMode('verify');
      handleEmailVerification();
    } else {
      // Try to detect based on oobCode
      detectActionType();
    }
  }, [oobCode, actionMode]);

  const detectActionType = async () => {
    try {
      // Try password reset first
      const email = await verifyPasswordResetCode(auth, oobCode);
      setMode('reset');
      setEmail(email);
      setStatus('form');
    } catch {
      try {
        // Try email verification
        await applyActionCode(auth, oobCode);
        setMode('verify');
        setStatus('success');
      } catch {
        setError('Invalid or expired link.');
        setStatus('error');
      }
    }
  };

  const handlePasswordReset = async () => {
    try {
      const email = await verifyPasswordResetCode(auth, oobCode);
      setEmail(email);
      setStatus('form');
    } catch {
      setError('Invalid or expired reset link.');
      setStatus('error');
    }
  };

  const handleEmailVerification = async () => {
    try {
      await applyActionCode(auth, oobCode);
      setStatus('success');
    } catch {
      setError('Invalid or expired verification link.');
      setStatus('error');
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      await confirmPasswordReset(auth, oobCode!, newPassword);
      toast({ 
        title: 'Password Reset Successful!', 
        description: 'Your password has been updated. Please use your new password to login.' 
      });
      navigate('/login');
    } catch (err: any) {
      console.error('Password reset error:', err);
      if (err.code === 'auth/weak-password') {
        setError('Password is too weak. Please use a stronger password.');
      } else if (err.code === 'auth/expired-action-code') {
        setError('Reset link has expired. Please request a new password reset.');
      } else {
        setError(err.message || 'Failed to reset password. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const togglePasswordVisibility = (field: keyof typeof showPasswords) => {
    setShowPasswords(prev => ({ ...prev, [field]: !prev[field] }));
  };

  return (
    <div className="min-h-screen bg-background relative overflow-hidden flex items-center justify-center px-4">
      {/* Animated Background */}
      <div className="absolute inset-0 overflow-hidden">
        {/* Grid Pattern */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(57,255,20,0.1)_1px,transparent_1px),linear-gradient(90deg,rgba(57,255,20,0.1)_1px,transparent_1px)] bg-[size:50px_50px] animate-pulse"></div>
        {/* Floating Particles */}
        <div className="absolute top-20 left-20 w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
        <div className="absolute top-40 right-32 w-1 h-1 bg-secondary rounded-full animate-bounce" style={{ animationDelay: '1s' }}></div>
        <div className="absolute bottom-32 left-40 w-3 h-3 bg-accent rounded-full animate-bounce" style={{ animationDelay: '2s' }}></div>
        <div className="absolute bottom-20 right-20 w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0.5s' }}></div>
        {/* Glowing Orbs */}
        <div className="absolute top-1/4 left-1/4 w-32 h-32 bg-primary/10 rounded-full blur-xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-40 h-40 bg-secondary/10 rounded-full blur-xl animate-pulse" style={{ animationDelay: '1s' }}></div>
      </div>

      <div className="relative z-10 w-full max-w-md">
        {/* Header with Animation */}
        <div className="text-center mb-8 animate-slide-up">
          <div className="inline-flex items-center gap-2 mb-4">
            <ShieldCheck className="w-8 h-8 text-primary animate-pulse" />
            <h1 className="text-5xl font-bold text-primary font-mono tracking-wider">
              HACKER<span className="text-secondary">0X1</span>
            </h1>
            <Key className="w-8 h-8 text-secondary animate-pulse" />
          </div>
          <div className="flex items-center justify-center gap-2 text-accent font-mono text-sm mb-2">
            <div className="w-2 h-2 bg-primary rounded-full animate-ping"></div>
            <span className="typing-effect">
              {mode === 'reset' ? '&gt; PASSWORD_RESET_PORTAL' : mode === 'verify' ? '&gt; EMAIL_VERIFICATION_PORTAL' : '&gt; AUTH_ACTION_PORTAL'}
            </span>
            <div className="w-2 h-2 bg-primary rounded-full animate-ping"></div>
          </div>
          <p className="text-muted-foreground font-mono text-xs">
            [SECURITY_LEVEL: MAXIMUM] [STATUS: PROCESSING]
          </p>
        </div>

        {/* Main Content */}
        <div className="glass-card border border-primary/30 rounded-xl p-8 shadow-2xl backdrop-blur-xl animate-fade-in">
          {status === 'loading' && (
            <div className="text-center">
              <div className="flex items-center justify-center gap-3 mb-4">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                <h2 className="text-2xl font-bold text-primary font-mono">PROCESSING_REQUEST</h2>
              </div>
              <div className="h-0.5 bg-gradient-to-r from-primary via-secondary to-transparent mb-6"></div>
              <div className="space-y-4">
                <div className="bg-black/20 p-4 rounded-lg border border-primary/20">
                  <p className="text-primary font-mono text-sm">
                    Analyzing authentication parameters...
                  </p>
                  <div className="mt-2 space-y-1">
                    <div className="flex items-center gap-2 text-xs text-accent">
                      <div className="w-2 h-2 bg-primary rounded-full animate-pulse"></div>
                      <span>Verifying action code...</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-accent">
                      <div className="w-2 h-2 bg-primary rounded-full animate-pulse" style={{ animationDelay: '0.5s' }}></div>
                      <span>Determining action type...</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-accent">
                      <div className="w-2 h-2 bg-primary rounded-full animate-pulse" style={{ animationDelay: '1s' }}></div>
                      <span>Initializing secure interface...</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {status === 'error' && (
            <div className="text-center">
              <div className="flex items-center justify-center gap-3 mb-4">
                <XCircle className="w-8 h-8 text-red-400 animate-shake" />
                <h2 className="text-2xl font-bold text-red-400 font-mono">ACCESS_DENIED</h2>
              </div>
              <div className="h-0.5 bg-gradient-to-r from-red-500 via-red-400 to-transparent mb-6"></div>
              <div className="space-y-4">
                <div className="bg-red-500/10 p-4 rounded-lg border border-red-500/30">
                  <p className="text-red-300 font-mono text-sm mb-2">
                    <strong>ERROR_DETAILS:</strong>
                  </p>
                  <p className="text-red-400 font-mono text-xs">{error}</p>
                </div>
                <div className="text-red-300 text-xs space-y-1">
                  <p>🔒 <strong>Possible causes:</strong></p>
                  <ul className="list-disc list-inside ml-2 space-y-1">
                    <li>Link has expired</li>
                    <li>Invalid action code</li>
                    <li>Action already completed</li>
                    <li>Network connectivity issues</li>
                  </ul>
                </div>
                <Button 
                  onClick={() => navigate('/login')} 
                  className="bg-primary text-black font-mono font-bold px-6 py-3 hover:bg-primary/90 transition-all duration-300"
                >
                  RETURN_TO_LOGIN
                </Button>
              </div>
            </div>
          )}

          {status === 'success' && mode === 'verify' && (
            <div className="text-center">
              <div className="flex items-center justify-center gap-3 mb-4">
                <ShieldCheck className="w-8 h-8 text-green-400 animate-bounce" />
                <h2 className="text-2xl font-bold text-green-400 font-mono">VERIFICATION_SUCCESS</h2>
              </div>
              <div className="h-0.5 bg-gradient-to-r from-green-500 via-green-400 to-transparent mb-6"></div>
              <div className="space-y-4">
                <div className="bg-green-500/10 p-4 rounded-lg border border-green-500/30">
                  <p className="text-green-300 font-mono text-sm mb-2">
                    <strong>EMAIL_VERIFIED_SUCCESSFULLY</strong>
                  </p>
                  <p className="text-green-400 font-mono text-xs">
                    Your email address has been verified and your account is now fully activated.
                  </p>
                </div>
                <div className="text-green-300 text-xs space-y-1">
                  <p>✅ <strong>What's next:</strong></p>
                  <ul className="list-disc list-inside ml-2 space-y-1">
                    <li>You can now access all features</li>
                    <li>Login with your credentials</li>
                    <li>Start exploring the platform</li>
                  </ul>
                </div>
                <Button 
                  onClick={() => navigate('/login')} 
                  className="bg-green-500 text-black font-mono font-bold px-6 py-3 hover:bg-green-600 transition-all duration-300"
                >
                  PROCEED_TO_LOGIN
                </Button>
              </div>
            </div>
          )}

          {status === 'form' && mode === 'reset' && (
            <>
              <div className="flex items-center gap-3 mb-4">
                <Key className="w-7 h-7 text-primary animate-pulse" />
                <h2 className="text-2xl font-bold text-primary font-mono">PASSWORD_RESET</h2>
              </div>
              <div className="h-0.5 bg-gradient-to-r from-primary via-secondary to-transparent mb-6"></div>
              
              <div className="mb-6 p-4 bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-blue-500/30 rounded-xl backdrop-blur-sm">
                <div className="flex items-center gap-3 mb-3">
                  <ShieldCheck className="w-5 h-5 text-blue-500" />
                  <div>
                    <h3 className="text-blue-500 font-mono text-sm font-bold">SECURITY_NOTICE</h3>
                    <p className="text-blue-400 text-xs">Create a new secure password for your account</p>
                  </div>
                </div>
                <div className="text-blue-300 text-xs space-y-1">
                  <p>🔐 <strong>Password requirements:</strong></p>
                  <ul className="list-disc list-inside ml-2 space-y-1">
                    <li>Minimum 6 characters</li>
                    <li>Use a strong, unique password</li>
                    <li>Consider using a password manager</li>
                  </ul>
                </div>
              </div>

              <form onSubmit={handleResetSubmit} className="space-y-6">
                <div>
                  <label className="block text-accent font-mono text-sm mb-2 flex items-center gap-2">
                    <span>📧</span>
                    EMAIL_ADDRESS:
                  </label>
                  <Input 
                    value={email} 
                    disabled 
                    className="bg-black/30 border-primary/20 text-primary font-mono opacity-70" 
                  />
                </div>
                
                <div>
                  <label className="block text-accent font-mono text-sm mb-2 flex items-center gap-2">
                    <Key className="w-4 h-4" />
                    NEW_PASSWORD:
                  </label>
                  <div className="relative">
                    <Input
                      type={showPasswords.newPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={e => setNewPassword(e.target.value)}
                      placeholder="Enter new password"
                      className="bg-black/50 border-primary/50 text-primary font-mono pr-10"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => togglePasswordVisibility('newPassword')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors"
                    >
                      {showPasswords.newPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                
                <div>
                  <label className="block text-accent font-mono text-sm mb-2 flex items-center gap-2">
                    <Key className="w-4 h-4" />
                    CONFIRM_PASSWORD:
                  </label>
                  <div className="relative">
                    <Input
                      type={showPasswords.confirmPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={e => setConfirmPassword(e.target.value)}
                      placeholder="Confirm new password"
                      className={`bg-black/50 border-primary/50 text-primary font-mono pr-10 ${
                        confirmPassword && newPassword !== confirmPassword 
                          ? 'border-red-500' 
                          : confirmPassword && newPassword === confirmPassword 
                            ? 'border-green-500' 
                            : ''
                      }`}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => togglePasswordVisibility('confirmPassword')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors"
                    >
                      {showPasswords.confirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {confirmPassword && (
                    <div className="text-xs font-mono mt-1">
                      {newPassword === confirmPassword ? (
                        <span className="text-green-400">✓ Passwords match</span>
                      ) : (
                        <span className="text-red-400">✗ Passwords do not match</span>
                      )}
                    </div>
                  )}
                </div>

                {error && (
                  <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
                    <p className="text-red-400 font-mono text-sm">{error}</p>
                  </div>
                )}

                <Button 
                  type="submit" 
                  disabled={loading || newPassword !== confirmPassword || newPassword.length < 6} 
                  className="w-full bg-primary text-black font-mono font-bold py-4 text-lg hover:bg-primary/90 hover:shadow-[0_0_25px_rgba(57,255,20,0.5)] transition-all duration-300 disabled:opacity-50 relative overflow-hidden group"
                >
                  <span className="relative z-10">
                    {loading ? (
                      <div className="flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        UPDATING_PASSWORD...
                      </div>
                    ) : (
                      'RESET_PASSWORD'
                    )}
                  </span>
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700"></div>
                </Button>
              </form>
            </>
          )}
        </div>

        <div className="text-center mt-6 animate-fade-in" style={{ animationDelay: '0.5s' }}>
          <button 
            onClick={() => navigate('/login')} 
            className="text-primary/70 hover:text-primary font-mono text-sm transition-colors flex items-center justify-center gap-2 group mx-auto"
          >
            <span className="group-hover:-translate-x-1 transition-transform">&lt;</span>
            RETURN_TO_LOGIN
            <div className="w-2 h-2 bg-current rounded-full animate-pulse"></div>
          </button>
        </div>
      </div>
    </div>
  );
} 