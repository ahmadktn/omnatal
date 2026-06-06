import { useEffect, useState } from 'react';
import { View, ActivityIndicator, StyleSheet, Platform } from 'react-native';
import { Slot, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import {
  Fraunces_400Regular_Italic,
  Fraunces_700Bold_Italic,
} from '@expo-google-fonts/fraunces';
import { Colors } from '@/constants/theme';
import { useAuthStore } from '@/store/authStore';
import { maxContentWidth } from '@/constants/responsive';
import { initializeDatabase } from '@/db/schema';
import { useOfflineSync } from '@/hooks/useOfflineSync';

function AdaptiveContainer({ children }: { children: React.ReactNode }) {
  if (Platform.OS !== 'web') return <>{children}</>;

  return (
    <View style={styles.webOuter}>
      <View style={styles.webInner}>
        {children}
      </View>
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Fraunces_400Regular_Italic,
    Fraunces_700Bold_Italic,
  });

  const [dbInitialized, setDbInitialized] = useState(false);
  const { isLoggedIn, isHydrated, role, hydrate } = useAuthStore();
  const router = useRouter();
  const segments = useSegments();

  // Initialize DB
  useEffect(() => {
    if (Platform.OS === 'web') {
      console.log('Skipping SQLite init on web (using fallback storage)');
      setDbInitialized(true);
      return;
    }
    
    initializeDatabase()
      .then(() => {
        console.log('Database initialized');
        setDbInitialized(true);
      })
      .catch(err => {
        console.error('Failed to initialize database', err);
        // On web, we might still want to allow the app to run even if DB fails
        setDbInitialized(true);
      });
  }, []);

  // Use offline sync hook
  useOfflineSync();

  useEffect(() => {
    hydrate();
  }, []);

  useEffect(() => {
    if (!fontsLoaded || !isHydrated) return;

    const inAuthGroup = segments[0] === '(auth)';
    const inPatientGroup = segments[0] === '(patient)';
    const inCHWGroup = segments[0] === '(chw)';

    if (isLoggedIn && inAuthGroup) {
      if (role === 'chw') {
        router.replace('/(chw)/');
      } else {
        router.replace('/home');
      }
      return;
    }

    if (!isLoggedIn && (inPatientGroup || inCHWGroup)) {
      router.replace('/role-select');
      return;
    }
  }, [fontsLoaded, isHydrated, isLoggedIn, role, segments]);

  if (!fontsLoaded || !isHydrated || !dbInitialized) {
    return (
      <View style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: Colors.background,
      }}>
        <ActivityIndicator color={Colors.primary} size="large" />
      </View>
    );
  }

  return (
    <AdaptiveContainer>
      <StatusBar style="auto" />
      <Slot />
    </AdaptiveContainer>
  );
}

const styles = StyleSheet.create({
  webOuter: {
    flex: 1,
    backgroundColor: '#F0F2F5', // Slightly darker background for web ambient
    alignItems: 'center',
    justifyContent: 'center',
  },
  webInner: {
    width: '100%',
    maxWidth: maxContentWidth,
    height: '100%',
    maxHeight: Platform.OS === 'web' ? '100vh' : 'auto',
    backgroundColor: Colors.background,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
    overflow: 'hidden',
  },
});
