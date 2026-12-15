import { createContext, useContext, useState, useEffect } from 'react';
import api from '../utils/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('cpm_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshSettings = async () => {
    try {
      const res = await api.get('/settings');
      setSettings(res.data);
    } catch (_err) {
      // Ignore if unauthenticated
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('cpm_token');
    if (!token) {
      setLoading(false);
      return;
    }
    Promise.all([api.get('/auth/me'), api.get('/settings')])
      .then(([meRes, setRes]) => {
        setUser(meRes.data.user);
        localStorage.setItem('cpm_user', JSON.stringify(meRes.data.user));
        setSettings(setRes.data);
      })
      .catch(() => {
        localStorage.removeItem('cpm_token');
        localStorage.removeItem('cpm_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const loginSuccess = (token, userData) => {
    localStorage.setItem('cpm_token', token);
    localStorage.setItem('cpm_user', JSON.stringify(userData));
    setUser(userData);
    refreshSettings();
  };

  const logout = () => {
    localStorage.removeItem('cpm_token');
    localStorage.removeItem('cpm_user');
    setUser(null);
    setSettings(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, setUser, settings, refreshSettings, loginSuccess, logout, loading }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
