// components/ui/RiskPill.tsx

import React, { memo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { RiskLevel } from '@/types';
import { getRiskColors, FontFamily, FontSize, Spacing, Radius } from '@/constants/theme';

interface RiskPillProps {
  level: RiskLevel;
  size?: 'sm' | 'md' | 'lg';
}

export const RiskPill = memo(({ level, size = 'md' }: RiskPillProps) => {
  const colors = getRiskColors(level);

  return (
    <View style={[
      styles.pill,
      { backgroundColor: colors.bg },
      size === 'sm' && styles.pillSm,
      size === 'lg' && styles.pillLg,
    ]}>
      <View style={[styles.dot, { backgroundColor: colors.color }]} />
      <Text style={[
        styles.label,
        { color: colors.text },
        size === 'sm' && styles.labelSm,
        size === 'lg' && styles.labelLg,
      ]}>
        {colors.label}
      </Text>
    </View>
  );
});

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.pill,
    gap: Spacing.xs,
  },
  pillSm: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
  },
  pillLg: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  label: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.sm,
    letterSpacing: 0.8,
  },
  labelSm: {
    fontSize: FontSize.xs,
  },
  labelLg: {
    fontSize: FontSize.base,
  },
});