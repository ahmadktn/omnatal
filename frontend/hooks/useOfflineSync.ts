import { useState, useEffect, useCallback, useRef } from 'react';
import { Platform } from 'react-native';
import { processQueue } from '@/db/syncQueue';
import { useAuthStore } from '@/store/authStore';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL 
  || 'https://omnatal-backend.cosmologictech.com.ng/api/v1';

interface OfflineSyncState {
  isOnline: boolean;
  isSyncing: boolean;
  lastSynced: Date | null;
  pendingCount: number;
}

export const useOfflineSync = (): OfflineSyncState => {
  const { token } = useAuthStore();
  const [isOnline, setIsOnline] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSynced, setLastSynced] = useState<Date | null>(
    null
  );
  const [pendingCount, setPendingCount] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval>>();

  const checkNetwork = useCallback(async () => {
    if (Platform.OS === 'web') {
      return typeof navigator !== 'undefined' ? navigator.onLine : true;
    }
    try {
      const Network = await import('expo-network');
      const state = await Network.getNetworkStateAsync();
      return state.isConnected && (state.isInternetReachable ?? true);
    } catch {
      return false;
    }
  }, []);

  const runSync = useCallback(async () => {
    if (!token || isSyncing) return;

    const online = await checkNetwork();
    if (!online) return;

    setIsSyncing(true);
    try {
      const result = await processQueue(BASE_URL, token);
      if (result.synced > 0) {
        setLastSynced(new Date());
      }
    } catch (error) {
      console.error('Sync error:', error);
    } finally {
      setIsSyncing(false);
    }
  }, [token, isSyncing, checkNetwork]);

  // Poll network state every 10 seconds
  useEffect(() => {
    const poll = async () => {
      const online = await checkNetwork();
      const wasOffline = !isOnline;
      setIsOnline(online ?? false);

      // If just came back online trigger sync
      if (online && wasOffline) {
        await runSync();
      }
    };

    poll();
    intervalRef.current = setInterval(poll, 10000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isOnline, checkNetwork, runSync]);

  return { isOnline, isSyncing, lastSynced, pendingCount };
};
