import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth } from '../lib/firebase';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, GoogleAuthProvider, signInWithPopup, sendEmailVerification, sendPasswordResetEmail } from 'firebase/auth';

interface User {
  _id: string;
  name: string;
  username: string;
  email: string;
  role: 'admin' | 'student';
  profileImage?: string;
  cubes: number;
  unlockedCourses?: string[];
  referralCode?: string;
  xp?: number;
  allocatedXp?: number;
  isActive?: boolean;
  lastLogin?: string;
  createdAt?: string;
}

type UserRole = 'admin' | 'student';

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (fullName: string, username: string, email: string, password: string, referralCode?: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  registerWithGoogle: () => Promise<void>;
  sendEmailVerification: () => Promise<void>;
  resendVerification: (email: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => void;
  updateCubeBalance: (newBalance: number) => void;
  updateUnlockedCourses: (unlockedCourses: string[]) => void;
  refreshUserData: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
  fetchWithAuth: (input: RequestInfo, init?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser);
        // console.log('Loaded user from localStorage:', parsedUser);
        return parsedUser;
      } catch (error) {
        console.error('Error parsing stored user:', error);
        return null;
      }
    }
    return null;
  });
  
  const [token, setToken] = useState<string | null>(() => {
    const storedToken = localStorage.getItem('token');
    if (storedToken) {
      // Check if token is expired
      try {
        const payload = JSON.parse(atob(storedToken.split('.')[1]));
        if (payload.exp && payload.exp * 1000 < Date.now()) {
          // console.log('Stored token is expired, clearing...');
          localStorage.removeItem('token');
          localStorage.removeItem('refreshToken');
          localStorage.removeItem('user');
          return null;
        }
      } catch (error) {
        // console.log('Error checking token expiration, clearing tokens...');
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        return null;
      }
    }
    return storedToken;
  });
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const login = async (email: string, password: string) => {
    setLoading(true);
    setError(null);
    try {
      console.log('Starting login process for:', email);
      // Sign in with Firebase Auth
      const userCred = await signInWithEmailAndPassword(auth, email, password);
      console.log('Firebase auth successful');
      const token = await userCred.user.getIdToken();
      console.log('Got Firebase token');

      // Send token to backend
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ email })
      });

      console.log('Backend response status:', res.status);
      const data = await res.json();
      console.log('Backend response data:', data);

      if (!res.ok) throw new Error(data.message || 'Login failed');
      // Ensure all required fields are included
      const userObj = { 
        ...data.user, 
        unlockedCourses: data.user.unlockedCourses || [],
        cubes: data.user.cubes || 0,
        xp: data.user.xp || 0,
        allocatedXp: data.user.allocatedXp || 0
      };
      setToken(data.token);
      setUser(userObj);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(userObj));

      // Navigate based on role
      if (data.user.role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/dashboard');
      }
    } catch (err: any) {
      console.error('Login error details:', err);
      // Handle specific Firebase errors
      if (err.code === 'auth/user-not-found') {
        setError('No account found with this email address. Please register first.');
      } else if (err.code === 'auth/wrong-password') {
        setError('Incorrect password. Please check your password and try again.');
      } else if (err.code === 'auth/invalid-email') {
        setError('Invalid email address format.');
      } else if (err.code === 'auth/invalid-credential') {
        setError('Invalid email or password. Please check your credentials and try again.');
      } else if (err.code === 'auth/too-many-requests') {
        setError('Too many failed attempts. Please try again later.');
      } else if (err.code === 'auth/user-disabled') {
        setError('This account has been disabled.');
      } else if (err.code === 'auth/email-not-verified') {
        setError('Please verify your email before logging in.');
      } else {
        setError(err.message || 'Login failed. Please try again.');
      }

      // Clear any stored data on login failure
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setToken(null);
      setUser(null);

      throw err;
    } finally {
      setLoading(false);
    }
  };

  const register = async (fullName: string, username: string, email: string, password: string, referralCode?: string) => {
    setLoading(true);
    setError(null);
    try {
      console.log('Starting registration for:', email);
      console.log('Firebase config check:', {
        apiKey: !!auth.app.options.apiKey,
        authDomain: auth.app.options.authDomain,
        projectId: auth.app.options.projectId
      });

      // Create user in Firebase Auth with retry logic
      let userCred;
      let retryCount = 0;
      const maxRetries = 3;

      while (retryCount < maxRetries) {
        try {
          console.log(`Registration attempt ${retryCount + 1}/${maxRetries}`);
          userCred = await createUserWithEmailAndPassword(auth, email, password);
          console.log('Firebase user created:', userCred.user.uid);
          break;
        } catch (firebaseError: any) {
          retryCount++;
          console.error(`Firebase registration attempt ${retryCount} failed:`, firebaseError);

          if (firebaseError.code === 'auth/network-request-failed' && retryCount < maxRetries) {
            console.log(`Retrying in ${retryCount * 2} seconds...`);
            await new Promise(resolve => setTimeout(resolve, retryCount * 2000));
            continue;
          }
          throw firebaseError;
        }
      }

      if (!userCred) {
        throw new Error('Failed to create Firebase user after multiple attempts');
      }

      const token = await userCred.user.getIdToken();
      console.log('Got Firebase token');
      // Send token to backend with retry logic
      let backendResponse;
      let backendRetryCount = 0;
      const maxBackendRetries = 2;

      while (backendRetryCount < maxBackendRetries) {
        try {
          console.log(`Backend registration attempt ${backendRetryCount + 1}/${maxBackendRetries}`);
          const res = await fetch('/api/auth/register', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ fullName, username, email, referralCode })
          });

          const data = await res.json();
          if (!res.ok) {
            console.error('Backend registration error:', data);
            throw new Error(data.message || 'Registration failed');
          }

          backendResponse = data;
          break;
        } catch (backendError: any) {
          backendRetryCount++;
          console.error(`Backend registration attempt ${backendRetryCount} failed:`, backendError);

          if (backendRetryCount < maxBackendRetries) {
            console.log(`Retrying backend call in 2 seconds...`);
            await new Promise(resolve => setTimeout(resolve, 2000));
            continue;
          }
          throw backendError;
        }
      }

      if (!backendResponse) {
        throw new Error('Failed to register with backend after multiple attempts');
      }
      console.log('Backend registration successful');
      // Return registration data for frontend
      return backendResponse;
    } catch (err: any) {
      console.error('Registration error details:', err);
      // Handle specific Firebase registration errors
      if (err.code === 'auth/email-already-in-use') {
        setError('An account with this email already exists. Please try logging in instead.');
      } else if (err.code === 'auth/invalid-email') {
        setError('Please enter a valid email address.');
      } else if (err.code === 'auth/weak-password') {
        setError('Password is too weak. Please use a stronger password (at least 6 characters).');
      } else if (err.code === 'auth/operation-not-allowed') {
        setError('Email/password accounts are not enabled. Please contact support.');
      } else if (err.code === 'auth/network-request-failed') {
        setError('Network connection failed. Please check your internet connection and try again. If the problem persists, try using a different network or VPN.');
      } else if (err.code === 'auth/timeout') {
        setError('Request timed out. Please check your internet connection and try again.');
      } else if (err.code === 'auth/too-many-requests') {
        setError('Too many failed attempts. Please wait a few minutes before trying again.');
      } else {
        setError(err.message || 'Registration failed. Please try again.');
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const loginWithGoogle = async () => {
    setLoading(true);
    setError(null);
    try {
      const provider = new GoogleAuthProvider();
      const userCred = await signInWithPopup(auth, provider);
      const token = await userCred.user.getIdToken();
      // Send token to backend
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ email: userCred.user.email })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Login failed');
      const userObj = {
        ...data.user,
        unlockedCourses: data.user.unlockedCourses || [],
        cubes: data.user.cubes || 0,
        xp: data.user.xp || 0,
        allocatedXp: data.user.allocatedXp || 0
      };
      setToken(data.token);
      setUser(userObj);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(userObj));
      if (data.user.role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/dashboard');
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const registerWithGoogle = async () => {
    setLoading(true);
    setError(null);
    try {
      const provider = new GoogleAuthProvider();
      const userCred = await signInWithPopup(auth, provider);
      const token = await userCred.user.getIdToken();
      // Send token to backend
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          fullName: userCred.user.displayName || userCred.user.email?.split('@')[0] || 'User',
          email: userCred.user.email
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Registration failed');
      // Success: redirect to login
      navigate('/login');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const sendEmailVerificationToUser = async () => {
    if (!auth.currentUser) {
      throw new Error('No user logged in');
    }
    await sendEmailVerification(auth.currentUser);
  };

  const resendVerification = async (email: string) => {
    setLoading(true);
    setError(null);
    try {
      // Try to use Firebase Auth directly first
      if (auth.currentUser) {
        await sendEmailVerification(auth.currentUser);
      } else {
        // If no current user, use backend endpoint as fallback
        const res = await fetch('/api/auth/resend-verification', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to resend verification');
      }
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (email: string) => {
    setLoading(true);
    setError(null);
    try {
      await sendPasswordResetEmail(auth, email);
    } catch (err: any) {
      console.error('Password reset error details:', err);
      // Handle specific Firebase password reset errors
      if (err.code === 'auth/user-not-found') {
        setError('No account found with this email address.');
      } else if (err.code === 'auth/invalid-email') {
        setError('Please enter a valid email address.');
      } else if (err.code === 'auth/too-many-requests') {
        setError('Too many password reset attempts. Please try again later.');
      } else {
        setError(err.message || 'Failed to send password reset email. Please try again.');
      }
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  }, [navigate]);

  const updateCubeBalance = (newBalance: number) => {
    if (user) {
      const updatedUser = { ...user, cubes: newBalance };
      setUser(updatedUser);
      localStorage.setItem('user', JSON.stringify(updatedUser));
    }
  };

  const updateUnlockedCourses = (unlockedCourses: string[]) => {
    if (user) {
      const updatedUser = { ...user, unlockedCourses };
      setUser(updatedUser);
      localStorage.setItem('user', JSON.stringify(updatedUser));
    }
  };

  const refreshUserData = useCallback(async () => {
    if (!user?._id || !token) return;
    
    try {
      const response = await fetch(`/api/users/${user._id}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.status === 401) {
            logout();
        throw new Error('Session expired');
      }
      
      const userData = await response.json();
      const updatedUser = { 
        ...user, 
        ...userData,
        unlockedCourses: userData.unlockedCourses || user.unlockedCourses || [],
        cubes: userData.cubes || user.cubes || 0,
        xp: userData.xp || user.xp || 0,
        allocatedXp: userData.allocatedXp || user.allocatedXp || 0
      };
      setUser(updatedUser);
      localStorage.setItem('user', JSON.stringify(updatedUser));
    } catch (error) {
      console.error('Error refreshing user data:', error);
    }
  }, [user?._id, token, logout]);

  // Helper for authenticated fetch
  const fetchWithAuth = useCallback(async (input: RequestInfo, init: RequestInit = {}) => {
    if (!token) {
      console.error('No access token available');
      throw new Error('No access token');
    }

    console.log('Making authenticated request to:', input);
    console.log('Token exists:', !!token);
    console.log('Token length:', token.length);

    // Prepare headers - don't override Content-Type for FormData
    const headers: Record<string, string> = {
      'Authorization': `Bearer ${token}`
    };

    // Only add other headers if they exist and aren't Content-Type for FormData
    if (init.headers) {
      Object.entries(init.headers).forEach(([key, value]) => {
        if (typeof value === 'string') {
          // Don't override Content-Type for FormData uploads
          if (key.toLowerCase() === 'content-type' && init.body instanceof FormData) {
            return;
          }
          headers[key] = value;
        }
      });
    }

    const response = await fetch(input, {
      ...init,
      headers
    });

    console.log('Response status:', response.status);

    if (response.status === 401) {
        console.error('Authentication failed, logging out');
        logout();
        throw new Error('Session expired, please login again');
    }

    return response;
  }, [token, logout]);

  return (
    <AuthContext.Provider value={{ user, token, loading, error, login, register, loginWithGoogle, registerWithGoogle, sendEmailVerification: sendEmailVerificationToUser, resendVerification, resetPassword, logout, updateCubeBalance, updateUnlockedCourses, refreshUserData, setUser, fetchWithAuth }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
