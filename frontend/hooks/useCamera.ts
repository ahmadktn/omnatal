import { useState, useEffect, useCallback } from 'react';
import { Platform } from 'react-native';

interface CameraState {
  hasPermission: boolean | null;
  isAvailable: boolean;
  requestPermission: () => Promise<boolean>;
}

export const useCamera = (): CameraState => {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);

  // Camera is not available on web
  const isAvailable = Platform.OS !== 'web';

  const requestPermission = useCallback(async (): Promise<boolean> => {
    if (Platform.OS === 'web') {
      setHasPermission(false);
      return false;
    }

    try {
      // Dynamically import to avoid web crash
      const { Camera } = await import('expo-camera');
      const { status } =
        await Camera.requestCameraPermissionsAsync();
      const granted = status === 'granted';
      setHasPermission(granted);
      return granted;
    } catch (error) {
      console.error('Camera permission error:', error);
      setHasPermission(false);
      return false;
    }
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') {
      setHasPermission(false);
      return;
    }

    const checkPermission = async () => {
      try {
        const { Camera } = await import('expo-camera');
        const { status } =
          await Camera.getCameraPermissionsAsync();
        setHasPermission(status === 'granted');
      } catch {
        setHasPermission(false);
      }
    };

    checkPermission();
  }, []);

  return { hasPermission, isAvailable, requestPermission };
};
