import { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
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

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Fraunces_400Regular_Italic,
    Fraunces_700Bold_Italic,
  });

  const { isLoggedIn, isHydrated, role, hydrate } = useAuthStore();
  const router = useRouter();
  const segments = useSegments();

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
        router.replace('/(patient)/home');
      }
      return;
    }

    if (!isLoggedIn && (inPatientGroup || inCHWGroup)) {
      router.replace('/(auth)/role-select');
      return;
    }
  }, [fontsLoaded, isHydrated, isLoggedIn, role, segments]);

  if (!fontsLoaded || !isHydrated) {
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
    <>
      <StatusBar style="auto" />
      <Slot />
    </>
  );
}
