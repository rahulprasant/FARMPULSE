import React, { useEffect, useState } from 'react';
import { Router, Route } from 'wouter';
import { QueryClientProvider, QueryClient } from '@tanstack/react-query';
import { AuthContext } from './context/AuthContext';
import { authAPI } from './lib/api';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import LoadingSpinner from './components/LoadingSpinner';

const queryClient = new QueryClient();

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const response = await authAPI.getCurrentUser();
      if (response.data && response.data.role === 'admin') {
        setUser(response.data);
        setIsAdmin(true);
      }
    } catch (error) {
      console.log('Not authenticated');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = (userData: any) => {
    setUser(userData);
    setIsAdmin(userData.role === 'admin');
  };

  const handleLogout = () => {
    setUser(null);
    setIsAdmin(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-green-50 to-green-100">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={{ user, isAdmin, setUser }}>
        <Router>
          {isAdmin && user ? (
            <>
              <Route path="/dashboard" component={DashboardPage} />
              <Route path="/" component={DashboardPage} />
            </>
          ) : (
            <>
              <Route path="/login" component={() => <LoginPage onLoginSuccess={handleLogin} />} />
              <Route path="/" component={() => <LoginPage onLoginSuccess={handleLogin} />} />
            </>
          )}
        </Router>
      </AuthContext.Provider>
    </QueryClientProvider>
  );
}
