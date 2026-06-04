// components/ui/Button.tsx

import React, { memo, useCallback } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
  Pressable,
} from 'react-native';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withSpring,
} from 'react-native-reanimated';
import { Colors, FontFamily, FontSize, Spacing, Radius, Shadow } from '@/constants/theme';
import { moderateScale } from '@/constants/responsive';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'white';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  icon?: React.ReactNode;
}

export const Button = memo(({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  style,
  textStyle,
  icon,
}: ButtonProps) => {

  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scale.value }],
    };
  });

  const handlePressIn = () => {
    scale.value = withSpring(0.96);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1);
  };

  const handlePress = useCallback(() => {
    if (!loading && !disabled) onPress();
  }, [onPress, loading, disabled]);

  return (
    <AnimatedPressable
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled || loading}
      style={[
        styles.base,
        styles[variant],
        styles[`size_${size}`],
        fullWidth && styles.fullWidth,
        (disabled || loading) && styles.disabled,
        animatedStyle,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === 'outline' || variant === 'ghost' || variant === 'white' ? Colors.primary : Colors.surface}
          size="small"
        />
      ) : (
        <>
          {icon && <Text style={styles.icon}>{icon}</Text>}
          <Text style={[
            styles.label,
            styles[`label_${variant}`],
            styles[`labelSize_${size}`],
            textStyle,
          ]}>
            {label}
          </Text>
        </>
      )}
    </AnimatedPressable>
  );
});

const styles = StyleSheet.create({
  base: {
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  fullWidth: {
    width: '100%',
  },
  disabled: {
    opacity: 0.5,
  },
  icon: {
    marginRight: moderateScale(Spacing.sm),
  },

  // Variants
  primary: {
    backgroundColor: Colors.primary,
    ...Shadow.md,
  },
  secondary: {
    backgroundColor: Colors.secondary,
    ...Shadow.md,
  },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: moderateScale(1.5),
    borderColor: Colors.primary,
  },
  ghost: {
    backgroundColor: Colors.primaryLight,
  },
  danger: {
    backgroundColor: Colors.danger,
    ...Shadow.md,
  },
  white: {
    backgroundColor: Colors.surface,
    ...Shadow.sm,
  },

  // Sizes
  size_sm: {
    paddingHorizontal: moderateScale(Spacing.md),
    paddingVertical: moderateScale(Spacing.xs + 2),
    minHeight: 40,
  },
  size_md: {
    paddingHorizontal: moderateScale(Spacing.xl),
    paddingVertical: moderateScale(Spacing.md),
    minHeight: 52,
  },
  size_lg: {
    paddingHorizontal: moderateScale(Spacing.xxl),
    paddingVertical: moderateScale(Spacing.base),
    minHeight: 60,
  },

  // Labels
  label: {
    fontFamily: FontFamily.semiBold,
    letterSpacing: moderateScale(0.5),
  },
  label_primary: { color: Colors.surface },
  label_secondary: { color: Colors.surface },
  label_outline: { color: Colors.primary },
  label_ghost: { color: Colors.primary },
  label_danger: { color: Colors.surface },
  label_white: { color: Colors.primary },

  labelSize_sm: { fontSize: moderateScale(FontSize.sm) },
  labelSize_md: { fontSize: moderateScale(FontSize.base) },
  labelSize_lg: { fontSize: moderateScale(FontSize.md) },
});
