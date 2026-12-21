import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { createApiClient, requestJson } from '../api/http.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const logout = useCallback(() => setSession(null), []);

  const authenticate = useCallback(async (endpoint, credentials) => {
    const response = await requestJson(endpoint, { method: 'POST', body: credentials });
    setSession({ token: response.token, user: response.user });
    return response.user;
  }, []);

  const login = useCallback((credentials) => authenticate('auth/login', credentials), [authenticate]);
  const register = useCallback((credentials) => authenticate('auth/register', credentials), [authenticate]);

  const api = useMemo(
    () => createApiClient({ token: session?.token, onUnauthorized: logout }),
    [logout, session?.token],
  );
  const value = useMemo(() => ({
    user: session?.user ?? null,
    isAuthenticated: Boolean(session?.token && session?.user),
    login,
    register,
    logout,
    api,
  }), [api, login, logout, register, session?.token, session?.user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider.');
  return context;
}
