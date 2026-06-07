// app/(patient)/_layout.tsx

import { Stack } from 'expo-router';
import { Colors } from '@/constants/theme';

export default function PatientLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.background },
        animation: 'slide_from_right',
      }}
    >
      {/* Main Tabs Group */}
      <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />

      {/* Detail Screens (Push from right) */}
      <Stack.Screen name="screens/risk-detail" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="screens/health-card" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="screens/notifications" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="screens/chat-checkin" options={{ animation: 'slide_from_right' }} />
      <Stack.Screen name="screens/daily-history" options={{ animation: 'slide_from_right' }} />

      {/* Task Modals (Slide from bottom) */}
      <Stack.Screen 
        name="screens/voice-checkin" 
        options={{ 
          presentation: 'modal',
          animation: 'slide_from_bottom' 
        }} 
      />
      <Stack.Screen 
        name="screens/bp-scan" 
        options={{ 
          presentation: 'modal',
          animation: 'slide_from_bottom' 
        }} 
      />
      <Stack.Screen 
        name="screens/anemia-scan" 
        options={{ 
          presentation: 'modal',
          animation: 'slide_from_bottom' 
        }} 
      />
      <Stack.Screen 
        name="screens/edit-profile" 
        options={{ 
          presentation: 'modal',
          animation: 'slide_from_bottom' 
        }} 
      />
    </Stack>
  );
}
