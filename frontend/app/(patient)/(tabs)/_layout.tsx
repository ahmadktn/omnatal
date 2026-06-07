// app/(patient)/(tabs)/_layout.tsx

import React from 'react';
import { Tabs } from 'expo-router';
import { BottomTabBar } from '@/components/ui/BottomTabBar';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => {
        // Map route name to active key used in BottomTabBar
        const routeName = props.state.routes[props.state.index].name;
        const activeKey = routeName === 'index' ? 'home' : routeName;
        return <BottomTabBar active={activeKey} />;
      }}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="check-in" options={{ title: 'Check-in' }} />
      <Tabs.Screen name="scans" options={{ title: 'Scans' }} />
      <Tabs.Screen name="timeline" options={{ title: 'Timeline' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}
