import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, FontFamily, FontSize, Spacing } from '@/constants/theme';
import { moderateScale, maxContentWidth } from '@/constants/responsive';

const { width, height } = Dimensions.get('window');

export default function SplashScreen() {
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => {
      router.replace('/role-select');
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.mainContent}>
        <View style={styles.circleTop} />
        <View style={styles.circleBottom} />

        <View style={styles.logoContainer}>
          <View style={styles.logoIcon}>
            <Text style={styles.logoEmoji}>🌸</Text>
          </View>
          <Text style={styles.wordmark}>Omnatal</Text>
          <Text style={styles.tagline}>Your pregnancy companion</Text>
        </View>

        <View style={styles.bottom}>
          <View style={styles.dotsContainer}>
            <View style={[styles.dot, styles.dotActive]} />
            <View style={styles.dot} />
            <View style={styles.dot} />
          </View>
          <Text style={styles.poweredBy}>Powered by AI • Offline First</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: maxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  circleTop: {
    position: 'absolute',
    top: moderateScale(-80),
    right: moderateScale(-80),
    width: moderateScale(300),
    height: moderateScale(300),
    borderRadius: moderateScale(150),
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  circleBottom: {
    position: 'absolute',
    bottom: moderateScale(-100),
    left: moderateScale(-60),
    width: moderateScale(350),
    height: moderateScale(350),
    borderRadius: moderateScale(175),
    backgroundColor: 'rgba(44,62,107,0.3)',
  },
  logoContainer: {
    alignItems: 'center',
    gap: moderateScale(Spacing.md),
  },
  logoIcon: {
    width: moderateScale(100),
    height: moderateScale(100),
    borderRadius: moderateScale(50),
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: moderateScale(Spacing.sm),
  },
  logoEmoji: { fontSize: moderateScale(52) },
  wordmark: {
    fontFamily: FontFamily.display,
    fontSize: moderateScale(48),
    color: Colors.surface,
    letterSpacing: moderateScale(1),
  },
  tagline: {
    fontFamily: FontFamily.regular,
    fontSize: moderateScale(16),
    color: 'rgba(255,255,255,0.75)',
    letterSpacing: moderateScale(0.5),
  },
  bottom: {
    position: 'absolute',
    bottom: moderateScale(Spacing.xxxl),
    alignItems: 'center',
    gap: moderateScale(Spacing.md),
  },
  dotsContainer: {
    flexDirection: 'row',
    gap: moderateScale(Spacing.sm),
  },
  dot: {
    width: moderateScale(8),
    height: moderateScale(8),
    borderRadius: moderateScale(4),
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  dotActive: {
    backgroundColor: Colors.surface,
    width: moderateScale(24),
  },
  poweredBy: {
    fontFamily: FontFamily.regular,
    fontSize: moderateScale(12),
    color: 'rgba(255,255,255,0.5)',
    letterSpacing: moderateScale(1),
  },
});
