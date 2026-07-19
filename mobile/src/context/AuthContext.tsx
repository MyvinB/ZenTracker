import React, { createContext, useState, useEffect, useContext } from 'react';
// We'll use AsyncStorage to store the token and API URL. Since we want to keep it simple and avoid extra native dependency installation issues in Expo Go,
// we can use React Native's standard storage if available, or we can use local memory + persistent storage fallback.
// In Expo, AsyncStorage is available via '@react-native-async-storage/async-storage'. Let's see if we should use local state that persists during app run,
// and write a helper that uses standard storage if installed, or falls back gracefully.
import { Platform } from 'react-native';

// Simple implementation of storage for React Native using custom in-memory storage or standard local storage in web
const storage = {
  getItem: async (key: string): Promise<string | null> => {
    if (Platform.OS === 'web') {
      return localStorage.getItem(key);
    }
    // For mobile, during testing we will use memory storage, or fallback to mock if AsyncStorage isn't installed yet
    return memoryStore[key] || null;
  },
  setItem: async (key: string, value: string): Promise<void> => {
    if (Platform.OS === 'web') {
      localStorage.setItem(key, value);
    } else {
      memoryStore[key] = value;
    }
  },
  removeItem: async (key: string): Promise<void> => {
    if (Platform.OS === 'web') {
      localStorage.removeItem(key);
    } else {
      delete memoryStore[key];
    }
  }
};

const memoryStore: { [key: string]: string } = {};

interface User {
  id: number;
  email: string;
}

interface AuthContextType {
  token: string | null;
  user: User | null;
  apiUrl: string;
  isLoading: boolean;
  login: (email: string, token: string, user: User) => Promise<void>;
  logout: () => Promise<void>;
  setApiUrl: (url: string) => Promise<void>;
  checkAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Default API URL (we will default to localhost for emulators, but users can change it in settings)
const DEFAULT_API_URL = Platform.OS === 'web'
  ? (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5001')
  : (Platform.OS === 'android' ? 'http://10.0.2.2:5001' : 'http://localhost:5001');

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [apiUrl, setApiUrlState] = useState<string>(DEFAULT_API_URL);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    loadStoredData();
  }, []);

  const loadStoredData = async () => {
    try {
      const storedToken = await storage.getItem('zb_token');
      const storedUser = await storage.getItem('zb_user');
      const storedApiUrl = await storage.getItem('zb_api_url');

      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      }
      if (Platform.OS === 'web') {
        const currentOrigin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5001';
        setApiUrlState(currentOrigin);
      } else if (storedApiUrl) {
        setApiUrlState(storedApiUrl);
      }
    } catch (e) {
      console.error('Failed to load auth data', e);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, userToken: string, userData: User) => {
    setToken(userToken);
    setUser(userData);
    await storage.setItem('zb_token', userToken);
    await storage.setItem('zb_user', JSON.stringify(userData));
  };

  const logout = async () => {
    setToken(null);
    setUser(null);
    await storage.removeItem('zb_token');
    await storage.removeItem('zb_user');
  };

  const setApiUrl = async (url: string) => {
    setApiUrlState(url);
    await storage.setItem('zb_api_url', url);
  };

  const checkAuth = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${apiUrl}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.status === 401 || res.status === 403) {
        await logout();
      }
    } catch (e) {
      // Network error, ignore or handle offline
    }
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        apiUrl,
        isLoading,
        login,
        logout,
        setApiUrl,
        checkAuth
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
