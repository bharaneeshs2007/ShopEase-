import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { authAPI } from '../api/services';
import {
  clearAuthToken,
  extractErrorMessage,
  getAuthToken,
  setAuthToken,
} from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadCurrentUser = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const data = await authAPI.getMe();
      setUser(data.user);
    } catch {
      clearAuthToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCurrentUser();
  }, [loadCurrentUser]);

  const login = async (credentials) => {
    const data = await authAPI.login(credentials);
    setAuthToken(data.token);
    setUser(data.user);
    toast.success(`Welcome back, ${data.user.name}!`);
    return data.user;
  };

  const register = async (payload) => {
    const data = await authAPI.register(payload);
    setAuthToken(data.token);
    setUser(data.user);
    toast.success('Welcome to ShopEase! Your account is ready.');
    return data.user;
  };

  const logout = async () => {
    try {
      await authAPI.logout();
    } catch {
      // Ignore network errors on stateless logout
    }
    clearAuthToken();
    setUser(null);
    toast.success('Signed out successfully.');
  };

  const updateUserState = (updatedUser) => {
    setUser(updatedUser);
  };

  const refreshProfile = async () => {
    try {
      const data = await authAPI.getMe();
      setUser(data.user);
      return data.user;
    } catch (err) {
      toast.error(extractErrorMessage(err));
      return null;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'admin',
        login,
        register,
        logout,
        updateUserState,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
