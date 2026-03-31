import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import api from '../lib/api';

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  phone?: string;
  location?: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (data: { name: string; email: string; password: string; phone?: string; location?: string }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Check existing session on mount
  useEffect(() => {
    api.get('/auth/me')
      .then(res => {
        if (res.data && res.data.role === 'delivery_partner') {
          setUser(res.data);
        } else if (res.data) {
          // Logged in but wrong role — clear session
          api.post('/auth/logout').catch(() => {});
          setUser(null);
        }
      })
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api.post('/auth/login', { email, password });
    if (res.data.role !== 'delivery_partner') {
      await api.post('/auth/logout').catch(() => {});
      throw new Error(`This email is registered as "${res.data.role}". This app is for delivery partners only. Please register a new delivery partner account.`);
    }
    setUser(res.data);
  };

  const signup = async (data: { name: string; email: string; password: string; phone?: string; location?: string }) => {
    const res = await api.post('/auth/register', { ...data, role: 'delivery_partner' });
    if (res.data && res.data.role === 'delivery_partner') {
      setUser(res.data);
    } else {
      throw new Error('Registration failed. Please try again.');
    }
  };

  const logout = async () => {
    await api.post('/auth/logout');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
