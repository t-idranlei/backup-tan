import { createContext, useEffect, useState, type ReactNode } from 'react';
import type { LoginCredentials, User } from '../types/user';
import * as authApi from '../api/auth.api';
import { clearAuth, getStoredUser, getToken, setStoredUser, setToken } from '../utils/storage';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (credentials: LoginCredentials) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => getStoredUser<User>());
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    // Verify token by fetching fresh user
    authApi
      .getMe()
      .then((fresh) => {
        setUser(fresh);
        setStoredUser(fresh);
      })
      .catch(() => {
        clearAuth();
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  async function login(credentials: LoginCredentials): Promise<User> {
    const { user: loggedInUser, token } = await authApi.login(credentials);
    setToken(token);
    setStoredUser(loggedInUser);
    setUser(loggedInUser);
    return loggedInUser;
  }

  async function logout(): Promise<void> {
    try {
      await authApi.logout();
    } catch (err) {
      console.error('Logout API failed:', err);
    } finally {
      clearAuth();
      setUser(null);
      // L3 Fix: Clear navigation history so the next user starts fresh at /login
      window.history.replaceState({}, document.title, '/login');
    }
  }

  async function refreshUser(): Promise<void> {
    const fresh = await authApi.getMe();
    setUser(fresh);
    setStoredUser(fresh);
  }

  const value: AuthContextValue = {
    user,
    loading,
    isAuthenticated: !!user,
    login,
    logout,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
