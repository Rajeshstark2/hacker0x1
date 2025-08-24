import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import {
  EyeIcon as Eye,
  EyeSlashIcon as EyeOff,
  ShieldCheckIcon as Shield,
  BoltIcon as Zap,
  LockClosedIcon as Lock,
  UserIcon as User,
  EnvelopeIcon as Mail,
  KeyIcon as Key,
  GlobeAltIcon as GoogleIcon,
  CodeBracketIcon as Github
} from '@heroicons/react/24/outline';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showVerificationMessage, setShowVerificationMessage] = useState(false);
  const [showPasswordReset, setShowPasswordReset] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const { login, loginWithGoogle, resendVerification, resetPassword } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();

  // Handle registration success message
  useEffect(() => {
    if (location.state?.message) {
      toast({
        title: "Registration Successful!",
        description: location.state.message,
      });

      // Pre-fill email if provided
      if (location.state?.email) {
        setEmail(location.state.email);
      }

      // Clear the state to prevent showing the message again on refresh
      navigate(location.pathname, { replace: true });
    }
  }, [location.state, toast, navigate, location.pathname]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setShowVerificationMessage(false);

    try {
      await login(email, password);
      // Success toast will be shown after successful login and navigation
      // The AuthContext handles navigation to dashboard/admin
    } catch (error: any) {
      console.error('Login error:', error);
      if (error.message?.includes('verify your email') || error.message?.includes('EMAIL_NOT_VERIFIED')) {
        setShowVerificationMessage(true);
        toast({
          title: "Email Verification Required",
          description: "Please verify your email before logging in.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Login Failed",
          description: error.message || "Invalid credentials. Please check your email and password.",
          variant: "destructive",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    try {
      await resendVerification(email);
      toast({
        title: "Verification Email Sent",
        description: "Please check your email and click the verification link.",
      });
    } catch (error: any) {
      toast({
        title: "Failed to Send Verification",
        description: error.message || "Please try again later.",
        variant: "destructive",
      });
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim()) {
      toast({
        title: "Email Required",
        description: "Please enter your email address.",
        variant: "destructive",
      });
      return;
    }

    setResetLoading(true);
    try {
      await resetPassword(resetEmail);
      toast({
        title: "Password Reset Email Sent",
        description: "Please check your email and follow the reset link to create a new password.",
      });
      setShowPasswordReset(false);
      setResetEmail('');
    } catch (error: any) {
      toast({
        title: "Password Reset Failed",
        description: error.message || "Please try again later.",
        variant: "destructive",
      });
    } finally {
      setResetLoading(false);
    }
  };

  const handleSocialLogin = (provider: string) => {
    toast({
      title: "Feature Coming Soon",
      description: `${provider} authentication will be available soon!`,
    });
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
            <Shield className="w-8 h-8 text-primary animate-pulse" />
            <h1 className="text-5xl font-bold brand-text tracking-wider">
              HACKER<span className="text-secondary">0X1</span>
            </h1>
            <Zap className="w-8 h-8 text-secondary animate-pulse" />
          </div>
          <div className="flex items-center justify-center gap-2 text-accent font-mono text-sm mb-2">
            <div className="w-2 h-2 bg-primary rounded-full animate-ping"></div>
            <span className="typing-effect">&gt; SECURE_LOGIN_PORTAL</span>
            <div className="w-2 h-2 bg-primary rounded-full animate-ping"></div>
          </div>
          <p className="text-muted-foreground font-mono text-xs">
            [ENCRYPTION_LEVEL: MAXIMUM] [STATUS: ONLINE]
          </p>
        </div>
        {/* Login Form with Enhanced Design */}
        <div className="glass-card border border-primary/30 rounded-xl p-8 shadow-2xl backdrop-blur-xl animate-fade-in">
          <div className="mb-6">
            <div className="flex items-center gap-3 mb-4">
              <Lock className="w-6 h-6 text-primary" />
              <h2 className="text-2xl font-bold section-header">
                ACCESS CONTROL
              </h2>
            </div>
            <div className="h-0.5 bg-gradient-to-r from-primary via-secondary to-transparent"></div>
          </div>
          
          {/* Email Verification Message */}
          {showVerificationMessage && (
            <div className="mb-6 p-6 bg-gradient-to-r from-yellow-500/10 to-orange-500/10 border border-yellow-500/30 rounded-xl backdrop-blur-sm">
              <div className="flex items-center gap-3 mb-4">
                <Mail className="w-6 h-6 text-yellow-500 animate-pulse" />
                <div>
                  <h3 className="text-yellow-500 card-title text-lg font-bold">EMAIL VERIFICATION REQUIRED</h3>
                  <p className="text-yellow-400 text-sm">Please verify your email before logging in</p>
                </div>
              </div>
              <div className="space-y-4">
                <div className="bg-black/20 p-4 rounded-lg border border-yellow-500/20">
                  <p className="text-yellow-300 font-mono text-sm mb-2">
                    Please check your email <span className="text-yellow-200 font-bold">{email}</span> and click the verification link to activate your account.
                  </p>
                  <div className="text-yellow-400 text-xs space-y-1">
                    <p>📧 <strong>Email not received?</strong></p>
                    <ul className="list-disc list-inside ml-2 space-y-1">
                      <li>Check your <strong>spam/junk folder</strong></li>
                      <li>Add <strong>noreply@hacker0x1-7efbc.firebaseapp.com</strong> to your contacts</li>
                      <li>Wait a few minutes and try again</li>
                    </ul>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button
                    onClick={handleResendVerification}
                    disabled={loading}
                    className="flex-1 bg-yellow-500 text-black font-mono font-bold hover:bg-yellow-600 transition-all duration-300"
                  >
                    {loading ? (
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                        SENDING...
                      </div>
                    ) : (
                      'RESEND VERIFICATION EMAIL'
                    )}
                  </Button>
                  <Button
                    onClick={() => setShowVerificationMessage(false)}
                    variant="outline"
                    className="border-yellow-500/50 text-yellow-500 hover:bg-yellow-500/10 font-mono"
                  >
                    CLOSE
                  </Button>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <div className="relative group">
                <label className="block text-accent font-mono text-sm mb-2 flex items-center gap-2">
                  <User className="w-4 h-4" />
                  EMAIL_ADDRESS:
                </label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-black/50 border-primary/50 text-primary font-mono focus:border-primary focus:ring-primary/20 focus:shadow-[0_0_15px_rgba(57,255,20,0.3)] transition-all duration-300 pl-4 h-12"
                  placeholder="hacker@0x1.com"
                  required
                />
                <div className="absolute inset-0 rounded-md border border-primary/20 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>
              </div>
              <div className="relative group">
                <label className="block text-accent font-mono text-sm mb-2 flex items-center gap-2">
                  <Lock className="w-4 h-4" />
                  PASSWORD:
                </label>
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="bg-black/50 border-primary/50 text-primary font-mono focus:border-primary focus:ring-primary/20 focus:shadow-[0_0_15px_rgba(57,255,20,0.3)] transition-all duration-300 pl-4 pr-12 h-12"
                    placeholder="••••••••••••"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
        </button>
                </div>
                <div className="absolute inset-0 rounded-md border border-primary/20 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>
              </div>
            </div>
            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-primary text-black font-mono font-bold py-4 text-lg hover:bg-primary/90 hover:shadow-[0_0_25px_rgba(57,255,20,0.5)] transition-all duration-300 disabled:opacity-50 relative overflow-hidden group"
            >
              <span className="relative z-10">
                {loading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                    AUTHENTICATING...
                  </div>
                ) : (
                  'HACK IN >>'
                )}
              </span>
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700"></div>
            </Button>
          </form>
          {/* Social Login Options */}
          <div className="mt-8">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-primary/30"></div>
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-4 text-muted-foreground font-mono">OR HACK WITH</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 mt-6">
              <Button
                type="button"
                variant="outline"
                onClick={loginWithGoogle}
                className="border-secondary/50 text-secondary hover:bg-secondary/10 hover:border-secondary font-mono h-12 group"
                disabled={loading}
              >
                <GoogleIcon className="w-5 h-5 mr-2 group-hover:animate-spin" />
                GOOGLE
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleSocialLogin('GitHub')}
                className="border-secondary/50 text-secondary hover:bg-secondary/10 hover:border-secondary font-mono h-12 group"
              >
                <Github className="w-5 h-5 mr-2 group-hover:animate-pulse" />
                GITHUB
              </Button>
            </div>
          </div>
          <div className="mt-8 text-center space-y-3">
            <p className="text-muted-foreground font-mono text-sm">
              NEW_TO_THE_MATRIX? <Link to="/register" className="text-secondary hover:text-primary transition-colors hover:underline">CREATE_ACCOUNT</Link>
            </p>
            <p className="text-muted-foreground font-mono text-xs">
              FORGOT_PASSWORD? <button onClick={() => setShowPasswordReset(true)} className="text-accent hover:text-primary transition-colors">RESET_ACCESS</button>
            </p>
          </div>
        </div>

        {/* Password Reset Modal */}
        {showPasswordReset && (
          <div 
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in"
            onClick={() => {
              setShowPasswordReset(false);
              setResetEmail('');
            }}
          >
            <div 
              className="glass-card border border-primary/30 rounded-xl p-8 shadow-2xl backdrop-blur-xl w-full max-w-md relative"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Close button */}
              <button
                onClick={() => {
                  setShowPasswordReset(false);
                  setResetEmail('');
                }}
                className="absolute top-4 right-4 text-muted-foreground hover:text-primary transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
              <div className="mb-6">
                <div className="flex items-center gap-3 mb-4">
                  <Key className="w-6 h-6 text-primary" />
                  <h2 className="text-2xl font-bold text-primary font-mono">
                    PASSWORD RESET
                  </h2>
                </div>
                <div className="h-0.5 bg-gradient-to-r from-primary via-secondary to-transparent"></div>
              </div>

              <div className="mb-6 p-4 bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-blue-500/30 rounded-xl backdrop-blur-sm">
                <div className="flex items-center gap-3 mb-3">
                  <Mail className="w-5 h-5 text-blue-500" />
                  <div>
                    <h3 className="text-blue-500 font-mono text-sm font-bold">RESET INSTRUCTIONS</h3>
                    <p className="text-blue-400 text-xs">Enter your email to receive a password reset link</p>
                  </div>
                </div>
                <div className="text-blue-300 text-xs space-y-1">
                  <p>📧 <strong>Reset process:</strong></p>
                  <ul className="list-disc list-inside ml-2 space-y-1">
                    <li>Enter your registered email address</li>
                    <li>Check your email for the reset link</li>
                    <li>Click the link to set a new password</li>
                    <li>Return here to login with your new password</li>
                  </ul>
                </div>
              </div>

              <form onSubmit={handlePasswordReset} className="space-y-6">
                <div className="relative group">
                  <label className="block text-accent font-mono text-sm mb-2 flex items-center gap-2">
                    <Mail className="w-4 h-4" />
                    EMAIL_ADDRESS:
                  </label>
                  <Input
                    type="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    className="bg-black/50 border-primary/50 text-primary font-mono focus:border-primary focus:ring-primary/20 focus:shadow-[0_0_15px_rgba(57,255,20,0.3)] transition-all duration-300 pl-4 h-12"
                    placeholder="hacker@0x1.com"
                    required
                  />
                  <div className="absolute inset-0 rounded-md border border-primary/20 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>
                </div>

                <div className="flex gap-3">
                  <Button
                    type="submit"
                    disabled={resetLoading}
                    className="flex-1 bg-primary text-black font-mono font-bold hover:bg-primary/90 hover:shadow-[0_0_25px_rgba(57,255,20,0.5)] transition-all duration-300 disabled:opacity-50"
                  >
                    {resetLoading ? (
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                        SENDING...
                      </div>
                    ) : (
                      'SEND RESET LINK'
                    )}
                  </Button>
                  <Button
                    type="button"
                    onClick={() => {
                      setShowPasswordReset(false);
                      setResetEmail('');
                    }}
                    variant="outline"
                    className="border-primary/50 text-primary hover:bg-primary/10 font-mono"
                  >
                    CANCEL
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        <div className="text-center mt-6 animate-fade-in" style={{ animationDelay: '0.5s' }}>
          <Link to="/" className="text-primary/70 hover:text-primary font-mono text-sm transition-colors flex items-center justify-center gap-2 group">
            <span className="group-hover:-translate-x-1 transition-transform">&lt;</span>
            RETURN_TO_MAINFRAME
            <div className="w-2 h-2 bg-current rounded-full animate-pulse"></div>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
