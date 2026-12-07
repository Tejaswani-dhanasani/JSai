import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  fetchCurrentUser,
  loginAccount,
  logoutAccount,
  registerAccount,
} from '../utils/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    try {
      const data = await fetchCurrentUser();
      setUser(data.user);
      setError('');
      return data.user;
    } catch (requestError) {
      if (requestError.status === 401) {
        setUser(null);
        setError('');
        return null;
      }
      setError(requestError.message);
      throw requestError;
    }
  }, []);

  useEffect(() => {
    refresh()
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, [refresh]);

  const login = async (credentials) => {
    const data = await loginAccount(credentials);
    setUser(data.user);
    setError('');
    return data.user;
  };

  const register = async (credentials) => {
    const data = await registerAccount(credentials);
    setUser(data.user);
    setError('');
    return data.user;
  };

  const logout = async () => {
    await logoutAccount();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, error, login, register, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
