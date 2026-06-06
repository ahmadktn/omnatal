// store/authStore.ts
import { create } from 'zustand';
import { Platform } from 'react-native';
import { UserRole, User } from '@/types';

interface AuthState {
  isLoggedIn: boolean;
  isHydrated: boolean;
  role: UserRole | null;
  token: string | null;
  user: User | null;
  setAuth: (token: string, user: User) => Promise<void>;
  logout: () => Promise<void>;
  hydrate: () => Promise<void>;
  updateUser: (updates: Partial<User>) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  isLoggedIn: false,
  isHydrated: false,
  role: null,
  token: null,
  user: null,

  setAuth: async (token, user) => {
    try {
      if (Platform.OS === 'web') {
        localStorage.setItem(
          'omnatal_token', token
        );
        localStorage.setItem(
          'omnatal_user', JSON.stringify(user)
        );
      } else {
        const SecureStore = 
          await import('expo-secure-store');
        await SecureStore.setItemAsync(
          'omnatal_token', token
        );
        await SecureStore.setItemAsync(
          'omnatal_user', JSON.stringify(user)
        );
      }
    } catch (e) {
      console.warn('Token save error:', e);
    }
    set({
      isLoggedIn: true,
      token,
      user,
      role: user.role,
    });
  },

  logout: async () => {
    try {
      if (Platform.OS === 'web') {
        localStorage.removeItem('omnatal_token');
        localStorage.removeItem('omnatal_user');
        localStorage.removeItem('omnatal_refresh_token');
      } else {
        const SecureStore = await import('expo-secure-store');
        await SecureStore.deleteItemAsync('omnatal_token');
        await SecureStore.deleteItemAsync('omnatal_user');
        await SecureStore.deleteItemAsync('omnatal_refresh_token');
      }
    } catch (e) {
      console.error('Failed to clear auth data', e);
    }
    set({ isLoggedIn: false, token: null, user: null, role: null });
  },

  hydrate: async () => {
    try {
      let token: string | null = null;
      let userStr: string | null = null;

      if (Platform.OS === 'web') {
        token = localStorage.getItem(
          'omnatal_token'
        );
        userStr = localStorage.getItem(
          'omnatal_user'
        );
      } else {
        const SecureStore = await import('expo-secure-store');
        token = await SecureStore.getItemAsync(
          'omnatal_token'
        );
        userStr = await SecureStore.getItemAsync(
          'omnatal_user'
        );
      }

      if (token && userStr) {
        const user = JSON.parse(userStr);
        set({
          isLoggedIn: true,
          token,
          user,
          role: user.role,
        });
      }
    } catch {}
    set({ isHydrated: true });
  },

  updateUser: (updates) =>
    set((state) => ({
      user: state.user ? { ...state.user, ...updates } : null,
    })),
}));
