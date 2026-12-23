import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQueryClient } from '@tanstack/react-query';
import { authAPI } from '../api';
import { setSignedOutHandler } from '../api/client';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
  phone?: string;
  allowedPages?: string[];
  clientId?: string;
  profilePicture?: string;
  avatar?: string;
  avatarUrl?: string;
}

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  /** Stores the token and user the server returned after a successful sign-in. */
  signIn: (token: string, user: any) => Promise<void>;
  logout: () => Promise<void>;
  isAdmin: boolean;
  isStaff: boolean;
  isClient: boolean;
  updateUser: (updates: Partial<AuthUser>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const clean = (u: any): AuthUser => ({
  ...u,
  id: String(u.id ?? u._id),
  role: String(u.role || '').toLowerCase(),
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const qc = useQueryClient();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(async () => {
    setToken(null);
    setUser(null);
    // The next person on this phone must not see this person's data.
    qc.clear();
    await AsyncStorage.multiRemove(['auth_token', 'user']);
  }, [qc]);

  useEffect(() => setSignedOutHandler(logout), [logout]);

  const save = useCallback((u: AuthUser) => {
    setUser(u);
    return AsyncStorage.setItem('user', JSON.stringify(u));
  }, []);

  // Role and allowed pages can change on the dashboard, so ask again on start.
  const refresh = useCallback(async () => {
    try {
      const { data } = await authAPI.me();
      if (!data || !(await AsyncStorage.getItem('auth_token'))) return;
      await save(clean({ ...data, id: data._id ?? data.id }));
    } catch {
      // Offline: keep what is stored. An ended session signs out by itself.
    }
  }, [save]);

  useEffect(() => {
    (async () => {
      try {
        const t = await AsyncStorage.getItem('auth_token');
        const u = await AsyncStorage.getItem('user');
        if (t && u) {
          setToken(t);
          setUser(clean(JSON.parse(u)));
          refresh();
        }
      } catch {
      } finally {
        setLoading(false);
      }
    })();
  }, [refresh]);

  const signIn = async (t: string, u: any) => {
    await AsyncStorage.setItem('auth_token', t);
    setToken(t);
    await save(clean(u));
    refresh();
  };

  const updateUser = (updates: Partial<AuthUser>) => {
    if (user) save({ ...user, ...updates });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        signIn,
        logout,
        isAdmin: user?.role === 'admin',
        isStaff: user?.role === 'staff',
        isClient: user?.role === 'client',
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
