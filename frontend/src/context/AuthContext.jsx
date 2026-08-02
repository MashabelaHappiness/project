import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { API, clearAuth, getUser, setAuth } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getUser());
  const [loading, setLoading] = useState(true);

  // On mount, if a stored token exists, verify it against /api/auth/me.
  useEffect(() => {
    let active = true;
    (async () => {
      if (!getUser()) {
        setLoading(false);
        return;
      }
      try {
        const data = await API.me();
        if (active) {
          setUser(data.user);
          localStorage.setItem('tl_user', JSON.stringify(data.user));
        }
      } catch {
        clearAuth();
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (payload) => {
    const data = await API.login(payload);
    setAuth(data);
    setUser(data.user);
    return data;
  }, []);

  const signup = useCallback(async (payload) => {
    const data = await API.signup(payload);
    setAuth(data);
    setUser(data.user);
    return data;
  }, []);

  const logout = useCallback(() => {
    clearAuth();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, isAuthenticated: !!user, isAdmin: user?.role === 'admin', login, signup, logout }),
    [user, loading, login, signup, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}

