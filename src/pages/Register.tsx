import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Eye, EyeOff, Github, Chrome, Shield, Zap, Lock, User, Mail, Gift, Users } from 'lucide-react';
import { isValidReferralCode } from '@/lib/referralCode';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth } from '@/lib/firebase';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    referralCode: ''
  });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [registrationSuccess, setRegistrationSuccess] = useState(false);
  const [registrationData, setRegistrationData] = useState<any>(null);
  const { register, registerWithGoogle, sendEmailVerification } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  // Add state for referral code validation
  const [referralCodeStatus, setReferralCodeStatus] = useState<'idle' | 'valid' | 'invalid' | 'checking'>('idle');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // For referralCode, always store as lowercase
    if (e.target.name === 'referralCode') {
      setFormData(prev => ({
        ...prev,
        referralCode: e.target.value.toLowerCase()
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [e.target.name]: e.target.value
      }));
    }
  };

  const validateForm = () => {
    if (!formData.name || !formData.email || !formData.password) {
      toast({
        title: "Validation Error",
        description: "All required fields must be completed",
        variant: "destructive",
      });
      return false;
    }
    if (formData.password !== formData.confirmPassword) {
      toast({
        title: "Password Mismatch",
        description: "Password confirmation does not match",
        variant: "destructive",
      });
      return false;
    }
    if (formData.password.length < 8) {
      toast({
        title: "Weak Security",
        description: "Password must be at least 8 characters for maximum security",
        variant: "destructive",
      });
      return false;
    }
    return true;
  };

  // Async function to check referral code existence
  const checkReferralCodeExists = async (code: string) => {
    setReferralCodeStatus('checking');
    if (!isValidReferralCode(code)) {
      setReferralCodeStatus('invalid');
      return false;
    }
    try {
      // TODO: Ensure this endpoint exists in backend
      const res = await fetch(`/api/auth/check-referral-code?code=${encodeURIComponent(code)}`);
      const data = await res.json();
      if (res.ok && data.exists) {
        setReferralCodeStatus('valid');
        return true;
      } else {
        setReferralCodeStatus('invalid');
        return false;
      }
    } catch {
      setReferralCodeStatus('invalid');
      return false;
    }
  };

  // Validate referral code on blur
  const handleReferralBlur = async () => {
    if (formData.referralCode.trim() === '') {
      setReferralCodeStatus('idle');
      return;
    }
    await checkReferralCodeExists(formData.referralCode.trim());
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    // If referral code is provided, check it before submitting
    if (formData.referralCode.trim() !== '') {
      setLoading(true);
      const exists = await checkReferralCodeExists(formData.referralCode.trim());
      if (!exists) {
        toast({
          title: 'Invalid Referral Code',
          description: 'Please enter a valid, existing referral code or leave blank.',
          variant: 'destructive',
        });
        setLoading(false);
        return;
      }
    }
    setLoading(true);
    try {
      console.log('Starting registration process...');
      const userData = await register(formData.name, formData.name, formData.email, formData.password, formData.referralCode.trim());
      // Send email verification
      await sendEmailVerification();
      setRegistrationSuccess(true);
      setRegistrationData(userData);
    toast({
      title: "Matrix Access Granted",
        description: "Registration successful! Please check your email to verify your account before logging in.",
    });
    } catch (error) {
      console.error('Registration error:', error);
      toast({
        title: "Registration Error",
        description: error instanceof Error ? error.message : "Registration failed",
        variant: "destructive",
      });
    } finally {
    setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    try {
      await sendEmailVerification();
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

  // Test function to check Firebase Auth
  const testFirebaseAuth = async () => {
    try {
      console.log('Testing Firebase Auth...');
      const testUser = await createUserWithEmailAndPassword(auth, 'test@example.com', 'password123');
      console.log('Test user created:', testUser.user.uid);
      toast({
        title: "Firebase Auth Test",
        description: "Firebase Auth is working!",
      });
    } catch (error: any) {
      console.error('Firebase Auth test error:', error);
      toast({
        title: "Firebase Auth Test Failed",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleSocialLogin = (provider: string) => {
    toast({
      title: "Feature Coming Soon",
      description: `${provider} registration will be available soon!`,
    });
  };

  return (
    <div className="min-h-screen bg-background relative overflow-hidden flex items-center justify-center px-4 py-8">
      {/* Enhanced Animated Background */}
      <div className="absolute inset-0 overflow-hidden">
        {/* Animated Grid */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(57,255,20,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(57,255,20,0.08)_1px,transparent_1px)] bg-[size:40px_40px] animate-pulse"></div>
        {/* Matrix Rain Effect */}
        <div className="absolute top-0 left-1/4 w-px h-full bg-gradient-to-b from-transparent via-primary/30 to-transparent animate-pulse" style={{ animationDelay: '0s' }}></div>
        <div className="absolute top-0 right-1/3 w-px h-full bg-gradient-to-b from-transparent via-secondary/30 to-transparent animate-pulse" style={{ animationDelay: '1s' }}></div>
        <div className="absolute top-0 left-3/4 w-px h-full bg-gradient-to-b from-transparent via-accent/30 to-transparent animate-pulse" style={{ animationDelay: '2s' }}></div>
        {/* Floating Elements */}
        <div className="absolute top-10 left-10 w-3 h-3 bg-primary/50 rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
        <div className="absolute top-32 right-16 w-2 h-2 bg-secondary/50 rounded-full animate-bounce" style={{ animationDelay: '0.5s' }}></div>
        <div className="absolute bottom-20 left-1/3 w-4 h-4 bg-accent/50 rounded-full animate-bounce" style={{ animationDelay: '1s' }}></div>
        {/* Glowing Orbs */}
        <div className="absolute top-1/3 left-1/5 w-24 h-24 bg-primary/5 rounded-full blur-xl animate-pulse"></div>
        <div className="absolute bottom-1/3 right-1/5 w-32 h-32 bg-secondary/5 rounded-full blur-xl animate-pulse" style={{ animationDelay: '1.5s' }}></div>
      </div>
      <div className="relative z-10 w-full max-w-lg">
        {/* Enhanced Header */}
        <div className="text-center mb-8 animate-slide-up">
          <div className="inline-flex items-center gap-3 mb-4">
            <Shield className="w-10 h-10 text-primary animate-pulse" />
            <h1 className="text-5xl font-bold text-primary font-mono tracking-wider">
              HACKER<span className="text-secondary">0X1</span>
            </h1>
            <Users className="w-10 h-10 text-secondary animate-pulse" />
          </div>
          <div className="flex items-center justify-center gap-2 text-accent font-mono text-sm mb-2">
            <div className="w-2 h-2 bg-primary rounded-full animate-ping"></div>
            <span className="typing-effect">&gt; RECRUITMENT_PROTOCOL_ACTIVE</span>
            <div className="w-2 h-2 bg-primary rounded-full animate-ping"></div>
          </div>
          <p className="text-muted-foreground font-mono text-xs">
            [SECURITY_CLEARANCE: PENDING] [INVITE_ONLY: TRUE]
          </p>
        </div>
        {/* Registration Form */}
        <div className="glass-card border border-primary/30 rounded-xl p-8 shadow-2xl backdrop-blur-xl animate-fade-in">
          {registrationSuccess ? (
            <div className="text-center space-y-6">
              <div className="flex items-center justify-center gap-3 mb-4">
                <Shield className="w-10 h-10 text-green-500" />
                <h2 className="text-2xl font-bold text-green-500 font-mono">
                  REGISTRATION SUCCESSFUL!
                </h2>
              </div>
              <div className="space-y-4">
                <p className="text-green-400 font-mono">
                  Your hacker profile has been created successfully!
                </p>
                
                {/* Rewards Section */}
                {registrationData && (
                  <div className="bg-gradient-to-r from-green-500/10 to-blue-500/10 p-4 rounded-lg border border-green-500/30">
                    <h3 className="text-green-300 font-mono font-bold mb-3">🎁 REWARDS EARNED</h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between items-center">
                        <span className="text-green-300">Default Cubes:</span>
                        <span className="text-green-200 font-bold">+{registrationData.totalCubes - (registrationData.referralReward || 0)}</span>
                      </div>
                      {registrationData.referralReward > 0 && (
                        <div className="flex justify-between items-center">
                          <span className="text-blue-300">Referral Bonus:</span>
                          <span className="text-blue-200 font-bold">+{registrationData.referralReward}</span>
                        </div>
                      )}
                      <div className="border-t border-green-500/30 pt-2 mt-2">
                        <div className="flex justify-between items-center">
                          <span className="text-yellow-300 font-bold">Total Cubes:</span>
                          <span className="text-yellow-200 font-bold text-lg">+{registrationData.totalCubes}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                
                <div className="bg-black/20 p-4 rounded-lg border border-yellow-500/20">
                  <p className="text-yellow-300 font-mono text-sm mb-2">
                    Please check your email <span className="text-yellow-200 font-bold">{formData.email}</span> and click the verification link to activate your account.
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
                <div className="space-y-3">
                  <Button
                    onClick={handleResendVerification}
                    className="w-full bg-yellow-500 text-black font-mono hover:bg-yellow-600"
                  >
                    RESEND VERIFICATION EMAIL
                  </Button>
                  <Button
                    onClick={() => navigate('/login')}
                    variant="outline"
                    className="w-full border-green-500 text-green-500 font-mono hover:bg-green-500 hover:text-black"
                  >
                    GO TO LOGIN
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <>
          <div className="mb-6">
            <div className="flex items-center gap-3 mb-4">
              <Zap className="w-6 h-6 text-primary" />
              <h2 className="text-2xl font-bold text-primary font-mono">
                JOIN THE MATRIX
              </h2>
            </div>
            <div className="h-0.5 bg-gradient-to-r from-primary via-secondary to-transparent"></div>
          </div>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 gap-4">
              <div className="relative group">
                <label className="block text-accent font-mono text-sm mb-2 flex items-center gap-2">
                  <User className="w-4 h-4" />
                  HACKER_NAME: <span className="text-destructive">*</span>
                </label>
                <Input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className="bg-black/50 border-primary/50 text-primary font-mono focus:border-primary focus:ring-primary/20 focus:shadow-[0_0_15px_rgba(57,255,20,0.3)] transition-all duration-300 h-12"
                  placeholder="Anonymous Hacker"
                  required
                />
              </div>
              <div className="relative group">
                <label className="block text-accent font-mono text-sm mb-2 flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  EMAIL_ADDRESS: <span className="text-destructive">*</span>
                </label>
                <Input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="bg-black/50 border-primary/50 text-primary font-mono focus:border-primary focus:ring-primary/20 focus:shadow-[0_0_15px_rgba(57,255,20,0.3)] transition-all duration-300 h-12"
                  placeholder="hacker@0x1.com"
                  required
                />
              </div>
              <div className="relative group">
                <label className="block text-accent font-mono text-sm mb-2 flex items-center gap-2">
                  <Lock className="w-4 h-4" />
                  PASSWORD: <span className="text-destructive">*</span>
                </label>
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    className="bg-black/50 border-primary/50 text-primary font-mono focus:border-primary focus:ring-primary/20 focus:shadow-[0_0_15px_rgba(57,255,20,0.3)] transition-all duration-300 pr-12 h-12"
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
              </div>
              <div className="relative group">
                <label className="block text-accent font-mono text-sm mb-2 flex items-center gap-2">
                  <Lock className="w-4 h-4" />
                  CONFIRM_PASSWORD: <span className="text-destructive">*</span>
                </label>
                <div className="relative">
                  <Input
                    type={showConfirmPassword ? "text" : "password"}
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    className="bg-black/50 border-primary/50 text-primary font-mono focus:border-primary focus:ring-primary/20 focus:shadow-[0_0_15px_rgba(57,255,20,0.3)] transition-all duration-300 pr-12 h-12"
                    placeholder="••••••••••••"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-primary transition-colors"
                  >
                    {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>
              <div className="relative group">
                <label className="block text-accent font-mono text-sm mb-2 flex items-center gap-2">
                  <Gift className="w-4 h-4" />
                  REFERRAL_CODE: <span className="text-muted-foreground text-xs">(OPTIONAL)</span>
                </label>
                <Input
                  type="text"
                  name="referralCode"
                  value={formData.referralCode}
                  onChange={handleChange}
                  onBlur={handleReferralBlur}
                  className={`bg-black/50 border-secondary/50 text-secondary font-mono focus:border-secondary focus:ring-secondary/20 focus:shadow-[0_0_15px_rgba(0,255,255,0.3)] transition-all duration-300 h-12 uppercase ${referralCodeStatus === 'invalid' ? 'border-red-500 text-red-400' : referralCodeStatus === 'valid' ? 'border-green-500 text-green-400' : ''}`}
                  placeholder="H0X1-USERNAME"
                />
                {referralCodeStatus === 'checking' && (
                  <p className="text-xs text-blue-400 font-mono mt-1">Checking referral code...</p>
                )}
                {referralCodeStatus === 'valid' && (
                  <p className="text-xs text-green-400 font-mono mt-1">Referral code accepted!</p>
                )}
                {referralCodeStatus === 'invalid' && (
                  <p className="text-xs text-red-400 font-mono mt-1">Referral code not found or invalid.</p>
                )}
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
                    PROCESSING_REGISTRATION...
                  </div>
                ) : (
                  'JOIN THE MATRIX >>'
                )}
              </span>
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700"></div>
            </Button>
          </form>
          {/* Social Registration Options */}
          <div className="mt-8">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-primary/30"></div>
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-4 text-muted-foreground font-mono">OR JOIN WITH</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 mt-6">
              <Button
                type="button"
                variant="outline"
                    onClick={registerWithGoogle}
                className="border-secondary/50 text-secondary hover:bg-secondary/10 hover:border-secondary font-mono h-12 group"
                    disabled={loading}
              >
                <Chrome className="w-5 h-5 mr-2 group-hover:animate-spin" />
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
              ALREADY_IN_THE_MATRIX? <Link to="/login" className="text-secondary hover:text-primary transition-colors hover:underline">ACCESS_ACCOUNT</Link>
            </p>
            <p className="text-xs text-muted-foreground font-mono">
              By joining, you agree to our <a href="#" className="text-accent hover:text-primary transition-colors">Terms of Service</a> and <a href="#" className="text-accent hover:text-primary transition-colors">Privacy Policy</a>
            </p>
          </div>
            </>
          )}
        </div>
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

export default Register;
