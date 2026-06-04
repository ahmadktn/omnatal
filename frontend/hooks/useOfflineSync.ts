// hooks/useOfflineSync.ts
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { patientService } from '../services/patientService';

/**
 * Hook to handle background synchronization of offline actions.
 */
export function useOfflineSync() {
  const isSyncing = useRef(false);

  const performSync = async () => {
    if (Platform.OS === 'web') return; // Skip sync engine on web if using mock storage
    
    if (isSyncing.current) return;
    isSyncing.current = true;

    try {
      // 1. Push local changes
      await patientService.pushSync();
      
      // 2. Pull remote changes (e.g., clinical readings)
      await patientService.pullSync();
      
      console.log('Background sync completed successfully');
    } catch (error) {
      console.error('Background sync failed:', error);
    } finally {
      isSyncing.current = false;
    }
  };

  useEffect(() => {
    // Poll for sync every 60 seconds
    const interval = setInterval(() => {
      performSync();
    }, 60000);

    // Initial sync on mount
    performSync();

    return () => clearInterval(interval);
  }, []);

  return { performSync };
}
