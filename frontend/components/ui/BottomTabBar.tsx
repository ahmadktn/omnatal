import React, { memo, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, FontFamily, Shadow, Spacing } from '@/constants/theme';
import { Routes } from '@/constants/routes';

export const BottomTabBar = memo(({ active }: { active: string }) => {
  const router = useRouter();

  const tabs = useMemo(() => [
    { key: 'home', icon: '🏠', label: 'Home', route: Routes.home },
    { key: 'check-in', icon: '🎙', label: 'Check-in', route: Routes.checkIn },
    { key: 'scans', icon: '🔬', label: 'Scans', route: Routes.scans },
    { key: 'timeline', icon: '📈', label: 'Timeline', route: Routes.timeline },
    { key: 'profile', icon: '👤', label: 'Profile', route: Routes.profile },
  ], []);

  return (
    <View style={styles.container}>
      {tabs.map((tab) => (
        <TouchableOpacity
          key={tab.key}
          onPress={() => router.push(tab.route as any)}
          activeOpacity={0.7}
          style={styles.tab}
        >
          <Text style={[
            styles.emoji,
            active === tab.key && styles.emojiActive,
          ]}>
            {tab.icon}
          </Text>
          <Text style={[
            styles.label,
            active === tab.key && styles.labelActive,
          ]}>
            {tab.label}
          </Text>
          {active === tab.key && <View style={styles.indicator} />}
        </TouchableOpacity>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingBottom: Platform.OS === 'web' ? Spacing.md : Spacing.xl,
    paddingTop: Spacing.sm,
    ...Shadow.lg,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xs,
    position: 'relative',
  },
  emoji: {
    fontSize: 22,
    opacity: 0.5,
  },
  emojiActive: {
    opacity: 1,
  },
  label: {
    fontFamily: FontFamily.medium,
    fontSize: 10,
    color: Colors.textMuted,
    marginTop: 2,
  },
  labelActive: {
    fontFamily: FontFamily.bold,
    color: Colors.primary,
  },
  indicator: {
    position: 'absolute',
    top: 0,
    width: 20,
    height: 3,
    borderRadius: 2,
    backgroundColor: Colors.primary,
  },
});
