import React, { createContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

export const AuthContext = createContext();

/** Decode JWT payload without verifying signature (client-side only). */
function decodeJWT(token) {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(base64));
  } catch {
    return null;
  }
}

/** Returns true if the token is present and not yet expired. */
function isTokenValid(token) {
  if (!token) return false;
  const payload = decodeJWT(token);
  if (!payload || !payload.exp) return false;
  // exp is in seconds; add 10s buffer
  return payload.exp * 1000 > Date.now() + 10_000;
}

export const AuthProvider = ({ children }) => {
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true);
  const autoLogoutTimer       = React.useRef(null);

  /** Schedule automatic logout when JWT expires. */
  const scheduleAutoLogout = useCallback((token) => {
    if (autoLogoutTimer.current) clearTimeout(autoLogoutTimer.current);
    const payload = decodeJWT(token);
    if (!payload?.exp) return;
    const msUntilExpiry = payload.exp * 1000 - Date.now();
    if (msUntilExpiry <= 0) return;
    autoLogoutTimer.current = setTimeout(() => {
      // Silently log out — the ProtectedRoute will redirect to /login
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setUser(null);
    }, msUntilExpiry);
  }, []);

  /** On mount: validate stored token, refresh user from API. */
  useEffect(() => {
    const token     = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');

    if (!token || !isTokenValid(token)) {
      // Token absent or expired — clear storage and finish loading
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setLoading(false);
      return;
    }

    // Optimistically set user from cache while we verify with the server
    if (savedUser) {
      try { setUser(JSON.parse(savedUser)); } catch { /* ignore */ }
    }

    const verifyWithServer = async () => {
      try {
        const { data } = await api.get('/auth/me');
        localStorage.setItem('user', JSON.stringify(data));
        setUser(data);
        scheduleAutoLogout(token);
      } catch {
        // Server rejected the token — force logout
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    verifyWithServer();

    return () => {
      if (autoLogoutTimer.current) clearTimeout(autoLogoutTimer.current);
    };
  }, [scheduleAutoLogout]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('token', data.access_token);
    localStorage.setItem('user', JSON.stringify(data.user));
    setUser(data.user);
    scheduleAutoLogout(data.access_token);
    return data;
  };

  const signup = async (name, email, password) => {
    await api.post('/auth/signup', { name, email, password });
    return login(email, password);
  };

  const logout = async () => {
    if (autoLogoutTimer.current) clearTimeout(autoLogoutTimer.current);
    try {
      // Notify server to blacklist the token
      await api.post('/auth/logout');
    } catch {
      // Best-effort — continue with client-side logout even if this fails
    }
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  const updateProfile = async (name, password, profile_image) => {
    const data = { name };
    if (password)      data.password      = password;
    if (profile_image) data.profile_image = profile_image;

    const { data: updated } = await api.put('/users/me', data);
    const mergedUser = { ...user, name: updated.name, profile_image: updated.profile_image };
    localStorage.setItem('user', JSON.stringify(mergedUser));
    setUser(mergedUser);
    return updated;
  };

  const isAuthenticated = !!user;

  return (
    <AuthContext.Provider value={{ user, login, signup, logout, updateProfile, loading, isAuthenticated }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
