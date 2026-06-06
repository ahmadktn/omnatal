// store/authStore.ts
import { create } from 'zustand';
import { storage } from '@/services/storage';
import { UserRole, User } from '@/types';

const ACCESS_TOKEN_KEY = 'auth_token';
const REFRESH_TOKEN_KEY = 'refresh_token';
const USER_KEY = 'user_data';

interface AuthState {
  isLoggedIn: boolean;
  isHydrated: boolean;
  role: UserRole | null;
  token: string | null;
  refreshToken: string | null;
  user: User | null;
  setAuth: (token: string, refreshToken: string, user: User) => Promise<void>;
  logout: () => Promise<void>;
  hydrate: () => Promise<void>;
  updateUser: (updates: Partial<User>) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  isLoggedIn: false,
  isHydrated: false,
  role: null,
  token: null,
  refreshToken: null,
  user: null,

  setAuth: async (token, refreshToken, user) => {
    try {
      await storage.setItem(ACCESS_TOKEN_KEY, token);
      await storage.setItem(REFRESH_TOKEN_KEY, refreshToken);
      await storage.setItem(USER_KEY, JSON.stringify(user));
    } catch (e) {
      console.error('Failed to save auth data', e);
    }
    set({ isLoggedIn: true, token, refreshToken, user, role: user.role });
  },

  logout: async () => {
    try {
      await storage.deleteItem(ACCESS_TOKEN_KEY);
      await storage.deleteItem(REFRESH_TOKEN_KEY);
      await storage.deleteItem(USER_KEY);
    } catch (e) {
      console.error('Failed to clear auth data', e);
    }
    set({ isLoggedIn: false, token: null, refreshToken: null, user: null, role: null });
  },

  hydrate: async () => {
    try {
      const token = await storage.getItem(ACCESS_TOKEN_KEY);
      const refreshToken = await storage.getItem(REFRESH_TOKEN_KEY);
      const userStr = await storage.getItem(USER_KEY);
      
      if (token && refreshToken && userStr) {
        const user = JSON.parse(userStr) as User;
        set({ isLoggedIn: true, token, refreshToken, user, role: user.role });
      }
    } catch (e) {
      console.error('Hydration failed', e);
    }
    set({ isHydrated: true });
  },

  updateUser: (updates) =>
    set((state) => ({
      user: state.user ? { ...state.user, ...updates } : null,
    })),
}));
