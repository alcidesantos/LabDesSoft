import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/auth';
import { getToken, setToken, limparToken } from '../api/client';

const AuthContext = createContext(null);

const USER_KEY = 'lab5_user';

function lerUserGuardado() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function guardarUser(user) {
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  else localStorage.removeItem(USER_KEY);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => lerUserGuardado());
  const [loading, setLoading] = useState(() => Boolean(getToken()));

  // Validar token no arranque (se existir)
  useEffect(() => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    let cancelado = false;
    authApi.me()
      .then((u) => {
        if (cancelado) return;
        setUser(u);
        guardarUser(u);
      })
      .catch(() => {
        if (cancelado) return;
        limparToken();
        guardarUser(null);
        setUser(null);
      })
      .finally(() => {
        if (!cancelado) setLoading(false);
      });
    return () => { cancelado = true; };
  }, []);

  const login = useCallback(async (email, password) => {
    const { token, user: u } = await authApi.login(email, password);
    setToken(token);
    guardarUser(u);
    setUser(u);
    return u;
  }, []);

  const logout = useCallback(() => {
    limparToken();
    guardarUser(null);
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, loading, login, logout }), [user, loading, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de AuthProvider');
  return ctx;
}