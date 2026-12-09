import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  fetchCurrentOrganization,
  loginOrganization,
  logoutOrganization,
  registerOrganization,
} from '../api/auth.api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [organization, setOrganization] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshMe = useCallback(async () => {
    try {
      const org = await fetchCurrentOrganization();
      setOrganization(org);
    } catch {
      setOrganization(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const register = useCallback(async (formData) => {
    const org = await registerOrganization(formData);
    setOrganization(org);
    return org;
  }, []);

  const login = useCallback(async (credentials) => {
    const org = await loginOrganization(credentials);
    setOrganization(org);
    return org;
  }, []);

  const logout = useCallback(async () => {
    await logoutOrganization();
    setOrganization(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        organization,
        loading,
        isAuthenticated: Boolean(organization),
        register,
        login,
        logout,
        refreshMe,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
