'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setAccessToken } from '@/lib/api';
import { disconnectSocket } from '@/lib/socket';
import type { ApiSuccessResponse, AuthResponseData, User, UserRole } from '@/types';

interface RegisterPayload {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  role: UserRole;
}

interface LoginPayload {
  email: string;
  password: string;
}

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<User | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshSession = useCallback(async (): Promise<User | null> => {
    try {
      const refreshRes = await api.post<ApiSuccessResponse<{ accessToken: string }>>(
        '/auth/refresh'
      );
      const token = refreshRes.data.data.accessToken;
      setAccessToken(token);

      const meRes = await api.get<ApiSuccessResponse<{ user: User }>>('/auth/me');
      setUser(meRes.data.data.user);
      return meRes.data.data.user;
    } catch {
      setAccessToken(null);
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    void (async () => {
      await refreshSession();
      setIsLoading(false);
    })();
  }, [refreshSession]);

  const login = useCallback(async (payload: LoginPayload): Promise<User> => {
    const res = await api.post<ApiSuccessResponse<AuthResponseData>>('/auth/login', payload);
    setAccessToken(res.data.data.accessToken);
    setUser(res.data.data.user);
    return res.data.data.user;
  }, []);

  const register = useCallback(async (payload: RegisterPayload): Promise<User> => {
    const res = await api.post<ApiSuccessResponse<AuthResponseData>>('/auth/register', payload);
    setAccessToken(res.data.data.accessToken);
    setUser(res.data.data.user);
    return res.data.data.user;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    try {
      await api.post('/auth/logout');
    } finally {
      disconnectSocket();
      setAccessToken(null);
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout, refreshSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}

