import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { UserRole, Patient, CHW } from '@/types';

const TOKEN_KEY = 'omnatal_token';
const USER_KEY = 'omnatal_user';

interface AuthState {
  isLoggedIn: boolean;
  isHydrated: boolean;
  role: UserRole | null;
  token: string | null;
  user: Patient | CHW | null;
  setAuth: (token: string, user: Patient | CHW) => Promise<void>;
  logout: () => Promise<void>;
  hydrate: () => Promise<void>;
  updateUser: (updates: Partial<Patient | CHW>) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  isLoggedIn: false,
  isHydrated: false,
  role: null,
  token: null,
  user: null,

  setAuth: async (token, user) => {
    try {
      await SecureStore.setItemAsync(TOKEN_KEY, token);
      await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
    } catch {}
    set({ isLoggedIn: true, token, user, role: user.role });
  },

  logout: async () => {
    try {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
      await SecureStore.deleteItemAsync(USER_KEY);
    } catch {}
    set({ isLoggedIn: false, token: null, user: null, role: null });
  },

  hydrate: async () => {
    try {
      const token = await SecureStore.getItemAsync(TOKEN_KEY);
      const userStr = await SecureStore.getItemAsync(USER_KEY);
      if (token && userStr) {
        const user = JSON.parse(userStr) as Patient | CHW;
        set({ isLoggedIn: true, token, user, role: user.role });
      }
    } catch {}
    set({ isHydrated: true });
  },

  updateUser: (updates) =>
    set((state) => ({
      user: state.user ? { ...state.user, ...updates } : null,
    })),
}));
