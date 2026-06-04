// services/authService.ts
import api from './api';
import { storage } from './storage';
import { User, UserRole } from '../types';

export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  role: UserRole;
  user_id: string;
}

export const authService = {
  /**
   * Login with phone and password
   */
  async login(phone: string, password: string): Promise<AuthResponse> {
    const response = await api.post('/auth/login', { phone, password });
    const authData: AuthResponse = response.data;
    
    // Persist tokens
    await storage.setItem('auth_token', authData.access_token);
    await storage.setItem('refresh_token', authData.refresh_token);
    
    // Fetch profile to get full user data
    const userResponse = await api.get('/auth/me', {
      headers: { Authorization: `Bearer ${authData.access_token}` }
    });
    await storage.setItem('user_data', JSON.stringify(userResponse.data));
    
    return authData;
  },

  /**
   * Register a new user
   */
  async register(data: {
    phone: string;
    password: string;
    role: UserRole;
    full_name: string;
    age?: number;
    gestational_week?: number;
    gravida?: number;
    parity?: number;
  }): Promise<any> {
    const response = await api.post('/auth/register', data);
    return response.data;
  },

  /**
   * Refresh the access token
   */
  async refresh(refreshToken: string): Promise<AuthResponse> {
    const response = await api.post('/auth/refresh', { refresh_token: refreshToken });
    const authData: AuthResponse = response.data;
    
    await storage.setItem('auth_token', authData.access_token);
    await storage.setItem('refresh_token', authData.refresh_token);
    
    return authData;
  },

  /**
   * Logout
   */
  async logout() {
    const refreshToken = await storage.getItem('refresh_token');
    if (refreshToken) {
      try {
        await api.post('/auth/logout', { refresh_token: refreshToken });
      } catch (e) {
        console.warn('Logout request failed', e);
      }
    }
    await storage.deleteItem('auth_token');
    await storage.deleteItem('refresh_token');
    await storage.deleteItem('user_data');
  },

  /**
   * Get currently logged in user from storage
   */
  async getCurrentUser(): Promise<User | null> {
    const data = await storage.getItem('user_data');
    return data ? JSON.parse(data) : null;
  }
};
