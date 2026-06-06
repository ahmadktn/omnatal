// components/ui/BottomTabBar.tsx

import React, { memo, useMemo, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, FontFamily, Shadow, Spacing, Radius } from '@/constants/theme';
import { Routes } from '@/constants/routes';
import {
  Home,
  Activity,
  Clock,
  User,
  Mic,
} from 'lucide-react-native';

// ── Tab item with scale animation on press ────────────────────
const TabItem = memo(({
  Icon,
  label,
  isActive,
  onPress,
}: {
  Icon: any;
  label: string;
  isActive: boolean;
  onPress: () => void;
}) => {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.88, duration: 80, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, friction: 4, useNativeDriver: true }),
    ]).start();
    onPress();
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      activeOpacity={1}
      style={styles.tab}
    >
      <Animated.View style={[styles.tabInner, { transform: [{ scale }] }]}>
        {isActive && <View style={styles.indicator} />}
        <Icon
          size={22}
          color={isActive ? Colors.primary : Colors.textMuted}
          strokeWidth={isActive ? 2.5 : 1.8}
        />
        <Text style={[styles.label, isActive && styles.labelActive]}>
          {label}
        </Text>
      </Animated.View>
    </TouchableOpacity>
  );
});

// ── Central AI Companion button ───────────────────────────────
const AICompanionButton = memo(({ onPress, isActive }: { onPress: () => void; isActive: boolean }) => {
  const glowAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!isActive) return;
    const glow = Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, { toValue: 1, duration: 1200, useNativeDriver: true }),
        Animated.timing(glowAnim, { toValue: 0, duration: 1200, useNativeDriver: true }),
      ])
    );
    glow.start();
    return () => glow.stop();
  }, [isActive]);

  const glowOpacity = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.7],
  });

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      style={styles.aiTab}
    >
      {/* Glow ring when active */}
      {isActive && (
        <Animated.View style={[styles.aiGlow, { opacity: glowOpacity }]} />
      )}
      <View style={[styles.aiButton, isActive && styles.aiButtonActive]}>
        <Mic size={26} color={Colors.surface} strokeWidth={2} />
      </View>
      <Text style={[styles.label, styles.aiLabel, isActive && styles.labelActive]}>
        Check-in
      </Text>
    </TouchableOpacity>
  );
});

// ── Main BottomTabBar ─────────────────────────────────────────
export const BottomTabBar = memo(({ active }: { active: string }) => {
  const router = useRouter();

  const leftTabs = useMemo(() => [
    { key: 'home', Icon: Home, label: 'Home', route: Routes.home },
    { key: 'scans', Icon: Activity, label: 'Scans', route: Routes.scans },
  ], []);

  const rightTabs = useMemo(() => [
    { key: 'timeline', Icon: Clock, label: 'Timeline', route: Routes.timeline },
    { key: 'profile', Icon: User, label: 'Profile', route: Routes.profile },
  ], []);

  return (
    <View style={styles.container}>
      {/* Left tabs */}
      {leftTabs.map((tab) => (
        <TabItem
          key={tab.key}
          Icon={tab.Icon}
          label={tab.label}
          isActive={active === tab.key}
          onPress={() => router.push(tab.route as any)}
        />
      ))}

      {/* Central AI Companion button */}
      <AICompanionButton
        onPress={() => router.push(Routes.checkIn as any)}
        isActive={active === 'check-in'}
      />

      {/* Right tabs */}
      {rightTabs.map((tab) => (
        <TabItem
          key={tab.key}
          Icon={tab.Icon}
          label={tab.label}
          isActive={active === tab.key}
          onPress={() => router.push(tab.route as any)}
        />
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
    paddingHorizontal: Spacing.xs,
    alignItems: 'flex-end',
    ...Shadow.lg,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
  },
  tabInner: {
    alignItems: 'center',
    paddingVertical: Spacing.xs,
    position: 'relative',
    gap: 3,
  },
  indicator: {
    position: 'absolute',
    top: -Spacing.sm,
    width: 20,
    height: 3,
    borderRadius: 2,
    backgroundColor: Colors.primary,
  },
  label: {
    fontFamily: FontFamily.medium,
    fontSize: 10,
    color: Colors.textMuted,
  },
  labelActive: {
    fontFamily: FontFamily.bold,
    color: Colors.primary,
  },

  // AI Companion central button
  aiTab: {
    flex: 1,
    alignItems: 'center',
    marginTop: -18, // Raised above the bar
    gap: 4,
  },
  aiButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.xl,
  },
  aiButtonActive: {
    backgroundColor: Colors.primaryDark,
  },
  aiGlow: {
    position: 'absolute',
    top: -4,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.primary,
    zIndex: -1,
  },
  aiLabel: {
    color: Colors.primary,
    fontFamily: FontFamily.semiBold,
  },
});
