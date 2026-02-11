import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

import { api, setAuthToken } from '../lib/api.js';

const AuthContext = createContext(null);

const STORAGE_KEY = 'machine_pms_auth';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed?.token) {
          setAuthToken(parsed.token);
          setToken(parsed.token);
          setUser(parsed.user || null);
        }
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
    setLoading(false);
  }, []);

  const value = useMemo(() => {
    async function login(email, password) {
      const res = await api.post('/auth/login', { email, password });
      const nextToken = res.data.token;
      const nextUser = res.data.user;
      setAuthToken(nextToken);
      setToken(nextToken);
      setUser(nextUser);
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ token: nextToken, user: nextUser }));
    }

    function logout() {
      setAuthToken(null);
      setToken(null);
      setUser(null);
      localStorage.removeItem(STORAGE_KEY);
    }

    return {
      token,
      user,
      loading,
      isAuthed: Boolean(token),
      role: user?.role || null,
      login,
      logout,
    };
  }, [token, user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
