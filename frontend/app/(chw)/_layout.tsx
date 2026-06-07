// app/(chw)/_layout.tsx

import { Stack } from 'expo-router';
import { Colors } from '@/constants/theme';

export default function CHWLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.background },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
      
      <Stack.Screen 
        name="patient-detail" 
        options={{ 
          animation: 'slide_from_right' 
        }} 
      />
      
      <Stack.Screen 
        name="clinical-input" 
        options={{ 
          presentation: 'modal',
          animation: 'slide_from_bottom' 
        }} 
      />
    </Stack>
  );
}
