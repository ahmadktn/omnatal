// services/api.ts
import axios from 'axios';
import { Platform } from 'react-native';
import { storage } from './storage';
import { useAuthStore } from '../store/authStore';

/**
 * For Web testing: http://localhost:8000
 * For Android Emulator: http://10.0.2.2:8000
 * For physical device: http://YOUR_COMPUTER_IP:8000
 */
const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'https://omnatal-backend.cosmologictech.com.ng/api/v1'; 

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add the auth token
api.interceptors.request.use(
  async (config) => {
    try {
      let token: string | null = null;
      if (Platform.OS === 'web') {
        token = localStorage.getItem(
          'omnatal_token'
        );
      } else {
        const SecureStore = 
          await import('expo-secure-store');
        token = await SecureStore.getItemAsync(
          'omnatal_token'
        );
      }
      if (token) {
        config.headers.Authorization = 
          `Bearer ${token}`;
      } else {
        console.warn(
          'No token found for request:',
          config.url
        );
      }
    } catch (e) {
      console.warn('Token read error:', e);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle errors globally
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Handle unauthorized (e.g., redirect to login or refresh token)
      console.warn('Unauthorized request - redirecting to login');
      if (Platform.OS === 'web') {
        localStorage.removeItem('omnatal_token');
        localStorage.removeItem('omnatal_user');
      } else {
        const SecureStore = await import('expo-secure-store');
        await SecureStore.deleteItemAsync('omnatal_token');
        await SecureStore.deleteItemAsync('omnatal_user');
      }
    }
    return Promise.reject(error);
  }
);

export default api;
