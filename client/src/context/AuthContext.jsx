import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [org, setOrg] = useState(null);
  const [loading, setLoading] = useState(true); // true while we check a saved token on page load

  // On first load, if a token is saved, ask the server who it belongs to.
  useEffect(() => {
    const restoreSession = async () => {
      if (!localStorage.getItem('token')) return setLoading(false);
      try {
        const { data } = await api.get('/auth/me');
        setOrg(data.organization);
      } catch {
        localStorage.removeItem('token');
      } finally {
        setLoading(false);
      }
    };
    restoreSession();
  }, []);

  const saveSession = (data) => {
    localStorage.setItem('token', data.token);
    setOrg(data.organization);
  };

  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    saveSession(data);
  }, []);

  // `formData` is a FormData because registration can include a logo file.
  const register = useCallback(async (formData) => {
    const { data } = await api.post('/auth/register', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
    saveSession(data);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setOrg(null);
  }, []);

  return <AuthContext.Provider value={{ org, loading, login, register, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
