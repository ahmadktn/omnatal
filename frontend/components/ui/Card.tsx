// components/ui/Card.tsx

import React, { memo } from 'react';
import { View, StyleSheet, ViewStyle, Platform } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Colors, Radius, Shadow, Spacing } from '@/constants/theme';
import { moderateScale } from '@/constants/responsive';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  variant?: 'elevated' | 'outlined' | 'flat' | 'glass';
  padding?: keyof typeof Spacing | number;
  animated?: boolean;
  delay?: number;
}

export const Card = memo(({
  children,
  style,
  variant = 'elevated',
  padding = 'base',
  animated = true,
  delay = 0,
}: CardProps) => {
  
  const paddingValue = typeof padding === 'string' ? Spacing[padding] : padding;
  const scaledPadding = moderateScale(paddingValue);

  const CardComponent = animated ? Animated.View : View;
  const animationProps = animated ? {
    entering: FadeInDown.delay(delay).springify().damping(15),
  } : {};

  return (
    <CardComponent
      {...animationProps}
      style={[
        styles.base,
        styles[variant],
        { padding: scaledPadding },
        style,
      ]}
    >
      {children}
    </CardComponent>
  );
});

const styles = StyleSheet.create({
  base: {
    borderRadius: Radius.xl,
    overflow: 'hidden',
  },
  elevated: {
    backgroundColor: Colors.surface,
    ...Shadow.md,
  },
  outlined: {
    backgroundColor: Colors.surface,
    borderWidth: moderateScale(1.5),
    borderColor: Colors.border,
  },
  flat: {
    backgroundColor: Colors.surfaceAlt,
  },
  glass: {
    backgroundColor: Colors.glass,
    borderWidth: moderateScale(1),
    borderColor: 'rgba(255, 255, 255, 0.5)',
    ...Platform.select({
      web: {
        backdropFilter: 'blur(10px)',
      },
    }),
  },
});
