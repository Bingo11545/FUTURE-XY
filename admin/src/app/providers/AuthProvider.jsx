import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [status, setStatus] = useState('loading');

  const refresh = useCallback(async () => {
    try {
      const payload = await api.get('/auth/me');
      setAdmin(payload.data);
      setStatus('authenticated');
    } catch (error) {
      setAdmin(null);
      setStatus(error.status === 401 ? 'anonymous' : 'error');
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Any API 401 (expired cookie, logout elsewhere, password change) ends the UI session.
  useEffect(() => {
    const onUnauthorized = () => {
      setAdmin(null);
      setStatus('anonymous');
    };
    window.addEventListener('fxy:unauthorized', onUnauthorized);
    return () => window.removeEventListener('fxy:unauthorized', onUnauthorized);
  }, []);

  const login = useCallback(async ({ email, password }) => {
    const payload = await api.post('/auth/login', { email, password });
    setAdmin(payload.data);
    setStatus('authenticated');
    return payload.data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setAdmin(null);
      setStatus('anonymous');
    }
  }, []);

  const value = useMemo(
    () => ({ admin, status, login, logout, refresh }),
    [admin, status, login, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
