// services/api.ts
import axios from 'axios';
import { storage } from './storage';

/**
 * For Web testing: http://localhost:8000
 * For Android Emulator: http://10.0.2.2:8000
 * For physical device: http://YOUR_COMPUTER_IP:8000
 */
const BASE_URL = 'http://localhost:8000/api/v1'; 

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add the auth token
api.interceptors.request.use(
  async (config) => {
    const token = await storage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors globally
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Handle unauthorized (e.g., redirect to login or refresh token)
      console.warn('Unauthorized request - redirecting to login');
      // Potential logic: await SecureStore.deleteItemAsync('auth_token');
    }
    return Promise.reject(error);
  }
);

export default api;
