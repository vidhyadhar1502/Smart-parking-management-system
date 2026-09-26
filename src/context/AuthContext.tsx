import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, authApi, userApi } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: { name: string; email: string; password: string; phone: string }) => Promise<User>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('smartparking_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('smartparking_jwt'));
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    if (token) {
      userApi
        .getProfile()
        .then((u) => {
          setUser(u);
          localStorage.setItem('smartparking_user', JSON.stringify(u));
        })
        .catch(() => {
          localStorage.removeItem('smartparking_jwt');
          localStorage.removeItem('smartparking_user');
          setToken(null);
          setUser(null);
        });
    }
  }, [token]);

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const res = await authApi.login(email, password);
      localStorage.setItem('smartparking_jwt', res.token);
      localStorage.setItem('smartparking_user', JSON.stringify(res.user));
      setToken(res.token);
      setUser(res.user);
      return res.user;
    } finally {
      setLoading(false);
    }
  };

  const register = async (payload: { name: string; email: string; password: string; phone: string }) => {
    setLoading(true);
    try {
      const res = await authApi.register(payload);
      localStorage.setItem('smartparking_jwt', res.token);
      localStorage.setItem('smartparking_user', JSON.stringify(res.user));
      setToken(res.token);
      setUser(res.user);
      return res.user;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('smartparking_jwt');
    localStorage.removeItem('smartparking_user');
    setToken(null);
    setUser(null);
  };

  const refreshProfile = async () => {
    if (!token) return;
    const updated = await userApi.getProfile();
    setUser(updated);
    localStorage.setItem('smartparking_user', JSON.stringify(updated));
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
