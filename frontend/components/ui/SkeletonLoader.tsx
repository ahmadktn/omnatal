// components/ui/SkeletonLoader.tsx

import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, ViewStyle } from 'react-native';
import { Colors, Radius } from '@/constants/theme';

interface SkeletonLoaderProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

export const SkeletonLoader = ({
  width = '100%',
  height = 16,
  borderRadius = Radius.md,
  style,
}: SkeletonLoaderProps) => {
  const shimmer = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(shimmer, {
          toValue: 0,
          duration: 900,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [shimmer]);

  const opacity = shimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [0.4, 0.85],
  });

  return (
    <Animated.View
      style={[
        styles.base,
        { width: width as any, height, borderRadius, opacity },
        style,
      ]}
    />
  );
};

// Pre-built block for a card-shaped skeleton
export const SkeletonCard = ({ style }: { style?: ViewStyle }) => (
  <View style={[styles.card, style]}>
    <SkeletonLoader width={120} height={22} borderRadius={Radius.pill} />
    <SkeletonLoader width="90%" height={14} style={{ marginTop: 12 }} />
    <SkeletonLoader width="60%" height={12} style={{ marginTop: 8 }} />
  </View>
);

const styles = StyleSheet.create({
  base: {
    backgroundColor: Colors.borderDark,
  },
  card: {
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.xl,
    padding: 20,
  },
});
