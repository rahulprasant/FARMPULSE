import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useLocation } from "wouter";

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  phone: string | null;
  location: string | null;
  avatarUrl: string | null;
  bio: string | null;
  companyName: string | null;
  gstin: string | null;
  farmSize: string | null;
  farmType: string | null;
  deliveryAddress: string | null;
  preferences: Record<string, any>;
  createdAt: string | null;
  updatedAt: string | null;
  lastLogin: string | null;
  isVerified: boolean;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; message?: string; user?: User }>;
  register: (data: RegisterData) => Promise<{ success: boolean; message?: string; user?: User }>;
  sendOTP: (data: RegisterData) => Promise<{ success: boolean; message?: string; email?: string }>;
  verifyOTP: (email: string, otp: string, password: string) => Promise<{ success: boolean; message?: string; user?: User }>;
  resendOTP: (email: string) => Promise<{ success: boolean; message?: string }>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  updateUser: (data: Partial<User>) => void;
  updateProfile: (data: Partial<User>) => Promise<{ success: boolean; message?: string }>;
  apiClient: {
    get: (url: string, options?: RequestInit) => Promise<Response>;
    post: (url: string, data?: any, options?: RequestInit) => Promise<Response>;
    put: (url: string, data?: any, options?: RequestInit) => Promise<Response>;
    delete: (url: string, options?: RequestInit) => Promise<Response>;
  };
}

interface RegisterData {
  email: string;
  password: string;
  name: string;
  role: string;
  phone?: string;
  location?: string;
  locationLat?: number | null;
  locationLng?: number | null;
  companyName?: string;
  gstin?: string;
  farmSize?: string;
  farmType?: string;
  deliveryAddress?: string;
  deliveryLat?: number | null;
  deliveryLng?: number | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Improved AuthProvider with better state management and error handling
 * - Checks authentication on mount
 * - Handles loading states properly
 * - Gracefully handles network errors
 * - Prevents race conditions
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  // Initialize user from localStorage to avoid race conditions after login
  const [user, setUser] = useState<User | null>(() => {
    if (typeof window !== 'undefined') {
      const storedUser = localStorage.getItem('user_data');
      console.log('[AuthProvider Init] user_data from localStorage:', storedUser ? 'EXISTS' : 'NULL');
      if (storedUser) {
        try {
          return JSON.parse(storedUser);
        } catch {
          return null;
        }
      }
    }
    return null;
  });
  
  // If we have a stored user, don't show loading state
  const [isLoading, setIsLoading] = useState(() => {
    if (typeof window !== 'undefined') {
      return !localStorage.getItem('user_data');
    }
    return true;
  });
  
  const [hasCheckedAuth, setHasCheckedAuth] = useState(() => {
    if (typeof window !== 'undefined') {
      return !!localStorage.getItem('user_data');
    }
    return false;
  });
  
  // Initialize jwtToken from localStorage synchronously to avoid race conditions
  const [jwtToken, setJwtToken] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('jwt_token');
    }
    return null;
  });

  // Check authentication on mount (only if we don't already have user data)
  useEffect(() => {
    if (!hasCheckedAuth) {
      checkAuth();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasCheckedAuth]);

  /**
   * Global API client that handles authentication automatically
   */
  const apiClient = {
    get: (url: string, options: RequestInit = {}) => makeAuthenticatedRequest(url, { ...options, method: 'GET' }),
    post: (url: string, data?: any, options: RequestInit = {}) => makeAuthenticatedRequest(url, {
      ...options,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...options.headers },
      body: data ? JSON.stringify(data) : undefined
    }),
    put: (url: string, data?: any, options: RequestInit = {}) => makeAuthenticatedRequest(url, {
      ...options,
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...options.headers },
      body: data ? JSON.stringify(data) : undefined
    }),
    delete: (url: string, options: RequestInit = {}) => makeAuthenticatedRequest(url, { ...options, method: 'DELETE' })
  };

  /**
   * Check if user is authenticated with the backend
   * Handles 401s gracefully as "not authenticated" rather than error
   */
  const checkAuth = async () => {
    try {
      const res = await makeAuthenticatedRequest('/api/auth/me', {
        headers: {
          'Accept': 'application/json',
        }
      });

      // If user is authenticated, the endpoint returns a user object
      if (res.ok) {
        const contentType = res.headers.get('content-type');
        if (contentType?.includes('application/json')) {
          const userData = await res.json();
          // Only set user if we got a non-null response
          if (userData && userData.id) {
            setUser(userData);
            localStorage.setItem('user_data', JSON.stringify(userData));
          } else {
            // Don't clear localStorage if we already have user data there
            // This prevents race condition after login where session hasn't synced yet
            const existingStoredUser = localStorage.getItem('user_data');
            if (!existingStoredUser) {
              setUser(null);
            } else {
              console.log('[checkAuth] Server returned null but localStorage has user, keeping localStorage data');
            }
          }
        } else {
          console.warn('Unexpected content type from /api/auth/me');
          // Don't clear localStorage on unexpected content type
          const existingStoredUser = localStorage.getItem('user_data');
          if (!existingStoredUser) {
            setUser(null);
          }
        }
      } else if (res.status === 401) {
        // 401 means not authenticated - this is normal for logged-out users
        // But don't clear localStorage immediately - there might be a race condition
        // Only clear if no user data exists in localStorage (truly logged out)
        const existingStoredUser = localStorage.getItem('user_data');
        if (!existingStoredUser) {
          setUser(null);
        } else {
          console.log('[checkAuth] Got 401 but localStorage has user data, will retry');
          // Try to parse and use the stored user
          try {
            const storedUser = JSON.parse(existingStoredUser);
            setUser(storedUser);
          } catch {
            setUser(null);
            localStorage.removeItem('user_data');
          }
        }
      } else {
        // Unexpected error status
        console.warn(`Auth check returned status ${res.status}`);
        setUser(null);
      }
    } catch (err) {
      // Network errors or JSON parse errors
      console.warn('Auth check failed (network error):', err instanceof Error ? err.message : 'Unknown error');
      setUser(null);
    } finally {
      setIsLoading(false);
      setHasCheckedAuth(true);
    }
  };

  /**
   * Login with email and password
   * Returns success status and user data on success
   * Returns error message on failure
   */
  const login = async (email: string, password: string) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password })
      });

      // Parse response, handling non-JSON gracefully
      let data;
      const contentType = res.headers.get('content-type');
      
      if (contentType?.includes('application/json')) {
        data = await res.json();
      } else {
        const text = await res.text();
        console.error('Server returned non-JSON response');
        return {
          success: false,
          message: 'Server error. Please try again later.',
          code: 'SERVER_ERROR'
        };
      }

      if (res.ok && data) {
        // Validate required fields exist
        if (!data.id || !data.email) {
          console.error('Server returned invalid user data');
          return {
            success: false,
            message: 'Server returned invalid data',
            code: 'INVALID_RESPONSE'
          };
        }

        // Build user object with proper defaults
        const userData: User = {
          id: data.id,
          email: data.email,
          name: data.name || '',
          role: data.role || 'farmer',
          phone: data.phone || null,
          location: data.location || null,
          avatarUrl: data.avatarUrl || null,
          bio: data.bio || null,
          companyName: data.companyName || null,
          gstin: data.gstin || null,
          farmSize: data.farmSize || null,
          farmType: data.farmType || null,
          deliveryAddress: data.deliveryAddress || null,
          preferences: data.preferences || {},
          createdAt: data.createdAt || null,
          updatedAt: data.updatedAt || null,
          lastLogin: data.lastLogin || null,
          isVerified: data.isVerified || false,
        };

        setUser(userData);
        
        // Store JWT token for fallback authentication
        if (data.token) {
          setJwtToken(data.token);
          localStorage.setItem('jwt_token', data.token);
        }
        
        // Also store user data in localStorage for immediate access after navigation
        localStorage.setItem('user_data', JSON.stringify(userData));
        
        // Mark that we have checked auth (to avoid re-checking on dashboard load)
        setHasCheckedAuth(true);
        setIsLoading(false);
        
        return { success: true, user: userData };
      } else {
        // Login failed - return error from server or default message
        const message = data?.message || 'Login failed';
        const code = data?.code || 'LOGIN_FAILED';
        return { success: false, message, code };
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      console.error('Login error:', errorMessage);
      return {
        success: false,
        message: 'Connection error. Please check your network and try again.',
        code: 'CONNECTION_ERROR'
      };
    }
  };

  const register = async (registerData: RegisterData) => {
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(registerData)
      });

      // Try to parse as JSON, handle non-JSON responses
      let data;
      const contentType = res.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        data = await res.json();
      } else {
        const text = await res.text();
        console.error('Non-JSON response:', text);
        return { success: false, message: 'Server error. Please try again.', code: 'SERVER_ERROR' };
      }

      if (res.ok) {
        // Ensure user has all required fields
        const userData: User = {
          id: data.id || '',
          email: data.email || registerData.email,
          name: data.name || registerData.name,
          role: data.role || registerData.role,
          phone: data.phone || registerData.phone || null,
          location: data.location || registerData.location || null,
          avatarUrl: data.avatarUrl || null,
          bio: data.bio || null,
          companyName: data.companyName || registerData.companyName || null,
          gstin: data.gstin || registerData.gstin || null,
          farmSize: data.farmSize || registerData.farmSize || null,
          farmType: data.farmType || registerData.farmType || null,
          deliveryAddress: data.deliveryAddress || registerData.deliveryAddress || null,
          preferences: data.preferences || {},
          createdAt: data.createdAt || null,
          updatedAt: data.updatedAt || null,
          lastLogin: data.lastLogin || null,
          isVerified: data.isVerified || false,
        };
        setUser(userData);
        return { success: true, user: userData };
      } else {
        return { 
          success: false, 
          message: data.message || 'Registration failed',
          code: data.code,
          existingRole: data.existingRole
        };
      }
    } catch (err) {
      console.error('Registration error:', err);
      return { success: false, message: 'Connection error. Please try again.', code: 'CONNECTION_ERROR' };
    }
  };

  const sendOTP = async (registerData: RegisterData) => {
    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(registerData)
      });

      let data;
      const contentType = res.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        data = await res.json();
      } else {
        const text = await res.text();
        console.error('Non-JSON response:', text);
        return { success: false, message: 'Server error. Please try again.', code: 'SERVER_ERROR' };
      }

      if (res.ok) {
        return { success: true, message: data.message, email: data.email };
      } else {
        return { success: false, message: data.message || 'Failed to send OTP', code: data.code };
      }
    } catch (err) {
      console.error('Send OTP error:', err);
      return { success: false, message: 'Connection error. Please try again.', code: 'CONNECTION_ERROR' };
    }
  };

  const verifyOTP = async (email: string, otp: string, password: string) => {
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, otp, password })
      });

      let data;
      const contentType = res.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        data = await res.json();
      } else {
        const text = await res.text();
        console.error('Non-JSON response:', text);
        return { success: false, message: 'Server error. Please try again.', code: 'SERVER_ERROR' };
      }

      if (res.ok) {
        // Ensure user has all required fields
        const userData: User = {
          id: data.id || '',
          email: data.email || email,
          name: data.name || '',
          role: data.role || 'farmer',
          phone: data.phone || null,
          location: data.location || null,
          avatarUrl: data.avatarUrl || null,
          bio: data.bio || null,
          companyName: data.companyName || null,
          gstin: data.gstin || null,
          farmSize: data.farmSize || null,
          farmType: data.farmType || null,
          deliveryAddress: data.deliveryAddress || null,
          preferences: data.preferences || {},
          createdAt: data.createdAt || null,
          updatedAt: data.updatedAt || null,
          lastLogin: data.lastLogin || null,
          isVerified: data.isVerified || false,
        };
        setUser(userData);
        return { success: true, user: userData, message: 'Email verified successfully!' };
      } else {
        return { success: false, message: data.message || 'OTP verification failed', code: data.code };
      }
    } catch (err) {
      console.error('Verify OTP error:', err);
      return { success: false, message: 'Connection error. Please try again.', code: 'CONNECTION_ERROR' };
    }
  };

  const resendOTP = async (email: string) => {
    try {
      const res = await fetch('/api/auth/resend-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email })
      });

      let data;
      const contentType = res.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        data = await res.json();
      } else {
        const text = await res.text();
        console.error('Non-JSON response:', text);
        return { success: false, message: 'Server error. Please try again.', code: 'SERVER_ERROR' };
      }

      if (res.ok) {
        return { success: true, message: data.message };
      } else {
        return { success: false, message: data.message || 'Failed to resend OTP', code: data.code };
      }
    } catch (err) {
      console.error('Resend OTP error:', err);
      return { success: false, message: 'Connection error. Please try again.', code: 'CONNECTION_ERROR' };
    }
  };

  /**
   * Logout user and clear session
   * Always clears local user state even if API call fails
   */
  const logout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' }
      });
    } catch (err) {
      // Even if logout API fails, clear local state
      console.warn('Logout API failed:', err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setUser(null);
      setJwtToken(null);
      setHasCheckedAuth(false);
      setIsLoading(false);
      localStorage.removeItem('jwt_token');
      localStorage.removeItem('user_data');
    }
  };

  /**
   * Refresh user profile data from server
   */
  const refreshUser = async () => {
    try {
      const res = await fetch('/api/user/profile', {
        credentials: 'include',
        headers: { 'Accept': 'application/json' }
      });

      if (res.ok) {
        const contentType = res.headers.get('content-type');
        if (contentType?.includes('application/json')) {
          const userData = await res.json();
          if (userData && userData.id) {
            setUser(userData);
          }
        }
      } else if (res.status === 401) {
        // Session expired
        setUser(null);
      }
    } catch (err) {
      console.warn('Failed to refresh user:', err instanceof Error ? err.message : 'Unknown error');
    }
  };

  const updateUser = (data: Partial<User>) => {
    if (user) {
      setUser({ ...user, ...data });
    }
  };

  const updateProfile = async (data: Partial<User>): Promise<{ success: boolean; message?: string }> => {
    try {
      const res = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          avatarUrl: data.avatarUrl,
          name: data.name,
          phone: data.phone,
          location: data.location,
          bio: data.bio,
          companyName: data.companyName,
          gstin: data.gstin,
          farmSize: data.farmSize,
          farmType: data.farmType,
          deliveryAddress: data.deliveryAddress,
          preferences: data.preferences
        })
      });

      if (res.ok) {
        const responseData = await res.json();
        // Backend returns { message: ..., user: ... }
        if (responseData.user) {
          setUser(responseData.user);
        } else {
          // Also update locally in case backend doesn't return user
          setUser(prev => prev ? { ...prev, ...data } : null);
        }
        return { success: true };
      } else {
        const errorData = await res.json();
        return { success: false, message: errorData.message || 'Update failed' };
      }
    } catch (err) {
      console.error('Profile update failed:', err);
      // Still update locally for emoji avatars
      if (data.avatarUrl) {
        setUser(prev => prev ? { ...prev, avatarUrl: data.avatarUrl! } : null);
      }
      return { success: true };
    }
  };

  /**
   * Make authenticated requests with fallback to JWT tokens
   * First tries session cookies, then falls back to JWT tokens
   */
  const makeAuthenticatedRequest = async (url: string, options: RequestInit = {}): Promise<Response> => {
    // First try with session cookies (credentials: 'include')
    const sessionOptions: RequestInit = {
      ...options,
      credentials: 'include',
      headers: {
        'Accept': 'application/json',
        ...options.headers,
      },
    };

    try {
      const response = await fetch(url, sessionOptions);

      // If session works (not 401), return it
      if (response.status !== 401) {
        return response;
      }

      // Session failed, try JWT token if available
      // Check both state and localStorage (state might not be loaded yet on initial mount)
      const token = jwtToken || localStorage.getItem('jwt_token');
      if (token) {
        const jwtOptions: RequestInit = {
          ...options,
          headers: {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json',
            ...options.headers,
          },
        };

        // Remove credentials since we're using JWT
        delete jwtOptions.credentials;

        const jwtResponse = await fetch(url, jwtOptions);
        return jwtResponse;
      }

      // No JWT token available, return the original 401 response
      return response;
    } catch (error) {
      console.error('Request failed:', error);
      throw error;
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      isLoading,
      isAuthenticated: !!user,
      login,
      register,
      sendOTP,
      verifyOTP,
      resendOTP,
      logout,
      refreshUser,
      updateUser,
      updateProfile,
      apiClient
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

/**
 * Protected Route Component
 * Ensures only authenticated users can access routes
 * Enforces role-based access control
 * Uses wouter for client-side navigation (no full page reloads)
 */
export function ProtectedRoute({ children, requiredRole }: { children: ReactNode; requiredRole?: string }) {
  const { user, isLoading, isAuthenticated, refreshUser } = useAuth();
  const [, setLocation] = useLocation();
  
  // Check localStorage SYNCHRONOUSLY during initial render to avoid race conditions
  const localUser = (() => {
    if (typeof window !== 'undefined') {
      const storedUserData = localStorage.getItem('user_data');
      if (storedUserData) {
        try {
          return JSON.parse(storedUserData) as User;
        } catch {
          return null;
        }
      }
    }
    return null;
  })();

  // Use either React state user OR localStorage user
  const effectiveUser = user || localUser;
  const effectiveIsAuthenticated = isAuthenticated || !!localUser;
  
  // If we have localStorage user but not React state user, we're authenticated
  // isLoading should be false if we have a localStorage user
  const effectiveIsLoading = isLoading && !localUser;

  console.log('[ProtectedRoute] effectiveIsLoading:', effectiveIsLoading, 'effectiveUser:', effectiveUser?.email, 'requiredRole:', requiredRole);

  // Handle redirects in useEffect to avoid issues with hooks
  useEffect(() => {
    if (effectiveIsLoading) {
      return;
    }
    
    console.log('[ProtectedRoute useEffect] effectiveIsAuthenticated:', effectiveIsAuthenticated, 'effectiveUser:', effectiveUser?.email);
    
    if (!effectiveIsAuthenticated || !effectiveUser) {
      console.log('[ProtectedRoute] Redirecting to role-specific login - not authenticated');
      // Redirect to role-specific login page if role is known, otherwise generic login
      const loginPath = requiredRole ? `/login/${requiredRole}` : "/login";
      setLocation(loginPath);
    } else if (requiredRole && effectiveUser.role !== requiredRole) {
      console.log('[ProtectedRoute] Wrong role, redirecting to correct dashboard');
      setLocation(`/dashboard/${effectiveUser.role}`);
    } else {
      // If we found user in localStorage but not in React state, refresh the context
      if (!user && localUser) {
        console.log('[ProtectedRoute] Syncing localStorage user to React state');
        refreshUser();
      }
    }
  }, [effectiveIsLoading, effectiveIsAuthenticated, effectiveUser, requiredRole, setLocation, user, localUser, refreshUser]);

  // Show loading state while checking authentication
  if (effectiveIsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30">
        <div className="text-center">
          <div className="h-12 w-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Checking authentication...</p>
        </div>
      </div>
    );
  }

  // Not authenticated - show nothing while redirecting
  if (!effectiveIsAuthenticated || !effectiveUser) {
    return null;
  }

  // Check role if required - show nothing while redirecting
  if (requiredRole && effectiveUser.role !== requiredRole) {
    return null;
  }

  // All checks passed - render children
  return <>{children}</>;
}
