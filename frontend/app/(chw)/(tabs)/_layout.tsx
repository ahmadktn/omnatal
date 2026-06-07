// app/(chw)/(tabs)/_layout.tsx

import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { Tabs } from 'expo-router';
import { Colors, FontFamily, Shadow } from '@/constants/theme';
import { Home, Users, Bell, User } from 'lucide-react-native';

const TabIcon = ({ Icon, label, focused }: { Icon: any, label: string, focused: boolean }) => (
  <View style={styles.tabIconContainer}>
    <Icon 
      size={22} 
      color={focused ? Colors.secondary : Colors.textMuted} 
      strokeWidth={focused ? 2.5 : 2}
    />
    <Text style={[styles.tabLabel, focused && styles.tabLabelFocused]}>{label}</Text>
  </View>
);

export default function CHWTabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarShowLabel: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ focused }) => <TabIcon Icon={Home} label="Home" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="patients"
        options={{
          title: 'Patients',
          tabBarIcon: ({ focused }) => <TabIcon Icon={Users} label="Patients" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: 'Alerts',
          tabBarIcon: ({ focused }) => <TabIcon Icon={Bell} label="Alerts" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ focused }) => <TabIcon Icon={User} label="Profile" focused={focused} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    height: Platform.OS === 'web' ? 70 : 88,
    paddingBottom: Platform.OS === 'web' ? 0 : 20,
    ...Shadow.lg,
  },
  tabIconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 10,
  },
  tabLabel: {
    fontFamily: FontFamily.medium,
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 4,
  },
  tabLabelFocused: {
    color: Colors.secondary,
    fontFamily: FontFamily.bold,
  },
});
