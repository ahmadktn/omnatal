// hooks/useOfflineSync.ts
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { patientService } from '../services/patientService';
import { useAuthStore } from '../store/authStore';

/**
 * Hook to handle background synchronization of offline actions.
 */
export function useOfflineSync() {
  const isSyncing = useRef(false);
  const { isLoggedIn, role } = useAuthStore();

  const performSync = async () => {
    if (Platform.OS === 'web' || !isLoggedIn) return;
    
    if (isSyncing.current) return;
    isSyncing.current = true;

    try {
      // 1. Push local changes (All roles)
      await patientService.pushSync();
      
      // 2. Pull remote changes (Patients only)
      if (role === 'patient') {
        await patientService.pullSync();
      }
      
      console.log('Background sync completed successfully');
    } catch (error: any) {
      // Only log errors that aren't network-related (silently fail if offline)
      if (error.response || error.request) {
        console.warn('Background sync failed (Network/API error):', error.message);
      } else {
        console.error('Background sync failed (App error):', error);
      }
    } finally {
      isSyncing.current = false;
    }
  };

  useEffect(() => {
    // Poll for sync every 60 seconds if logged in
    const interval = setInterval(() => {
      if (isLoggedIn) {
        performSync();
      }
    }, 60000);

    if (isLoggedIn) {
      performSync();
    }

    return () => clearInterval(interval);
  }, [isLoggedIn]);

  return { performSync };
}
