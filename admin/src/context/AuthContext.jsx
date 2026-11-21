import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { TOKEN_KEY } from '../api/api';
import { adminLogin, getMe, logoutAdmin } from '../api/authApi';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  const clear = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setAdmin(null);
  }, []);

  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) { setLoading(false); return; }
    getMe()
      .then((d) => (d.user.role === 'admin' ? setAdmin(d.user) : clear()))
      .catch(clear)
      .finally(() => setLoading(false));
  }, [clear]);

  useEffect(() => {
    window.addEventListener('auth:expired', clear);
    return () => window.removeEventListener('auth:expired', clear);
  }, [clear]);

  const login = async (creds) => {
    const data = await adminLogin(creds);
    localStorage.setItem(TOKEN_KEY, data.token);
    setAdmin(data.user);
    return data.user;
  };

  const logout = async () => {
    try { await logoutAdmin(); } catch { /* ignore */ }
    clear();
  };

  return <AuthContext.Provider value={{ admin, loading, login, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
