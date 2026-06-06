// components/ui/Waveform.tsx

import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet } from 'react-native';
import { Colors } from '@/constants/theme';

const BAR_COUNT = 7;
const BASE_HEIGHT = 8;

interface WaveformProps {
  isActive: boolean;
  color?: string;
  barCount?: number;
}

export const Waveform = ({ isActive, color = Colors.surface, barCount = BAR_COUNT }: WaveformProps) => {
  const bars = useRef<Animated.Value[]>(
    Array.from({ length: barCount }, () => new Animated.Value(BASE_HEIGHT))
  ).current;

  useEffect(() => {
    if (!isActive) {
      bars.forEach((bar) => {
        Animated.spring(bar, {
          toValue: BASE_HEIGHT,
          friction: 5,
          useNativeDriver: false,
        }).start();
      });
      return;
    }

    // Staggered looping animation per bar
    const animations = bars.map((bar, i) => {
      const maxHeight = 18 + (i % 3) * 14; // vary heights: 18, 32, 46
      return Animated.loop(
        Animated.sequence([
          Animated.delay(i * 80),
          Animated.timing(bar, {
            toValue: maxHeight,
            duration: 350 + i * 40,
            useNativeDriver: false,
          }),
          Animated.timing(bar, {
            toValue: BASE_HEIGHT + (i % 2) * 6,
            duration: 350 + i * 40,
            useNativeDriver: false,
          }),
        ])
      );
    });

    animations.forEach((a) => a.start());
    return () => animations.forEach((a) => a.stop());
  }, [isActive]);

  return (
    <View style={styles.container}>
      {bars.map((bar, i) => (
        <Animated.View
          key={i}
          style={[
            styles.bar,
            {
              height: bar,
              backgroundColor: color,
              opacity: isActive ? 1 : 0.3,
            },
          ]}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 48,
  },
  bar: {
    width: 5,
    borderRadius: 3,
  },
});
