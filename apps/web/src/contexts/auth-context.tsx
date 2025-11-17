'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import apiClient from '@/lib/api-client';
import { toast } from 'sonner';

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'ADMIN' | 'TRAINER' | 'CLIENT';
  profileImage?: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    role: 'TRAINER' | 'CLIENT';
  }) => Promise<void>;
  logout: () => void;
  refetchUser: () => Promise<void>;
  setUser: (user: User | null) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const token = localStorage.getItem('baakapp_auth_token');

      if (token) {
        // Fetch fresh user data from backend
        const response = await apiClient.getCurrentUser();
        setUser(response.data.user);
        localStorage.setItem('baakapp_user_data', JSON.stringify(response.data.user));
      }
    } catch (error) {
      console.error('Auth check failed:', error);
      logout();
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      const response = await apiClient.login(email, password);

      // Set user state
      setUser(response.user);

      toast.success('Welcome back!');

      // Use window.location.href to force a full page reload
      // This ensures fresh user data is loaded from the server
      if (response.user.role === 'ADMIN' || response.user.role === 'TRAINER') {
        window.location.href = '/dashboard/trainer';
      } else {
        window.location.href = '/dashboard/client';
      }
    } catch (error: any) {
      const message = error.response?.data?.error || 'Invalid email or password';
      toast.error(message || 'Login failed');
      throw error;
    }
  };

  const register = async (data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    role: 'TRAINER' | 'CLIENT';
  }) => {
    try {
      await apiClient.register(data);

      toast.success('Account created! Logging you in...');

      // Auto login after registration (will redirect via window.location.href)
      await login(data.email, data.password);
    } catch (error: any) {
      const message = error.response?.data?.error || 'Registration failed';
      toast.error(message || 'Registration failed');
      throw error;
    }
  };

  const logout = () => {
    apiClient.logout();
    setUser(null);
    router.push('/');

    toast.success('You have been successfully logged out.');
  };

  const refetchUser = async () => {
    try {
      const response = await apiClient.getCurrentUser();
      setUser(response.data.user);
      localStorage.setItem('baakapp_user_data', JSON.stringify(response.data.user));
    } catch (error) {
      console.error('Failed to refetch user:', error);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        refetchUser,
        setUser,
      }}
    >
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