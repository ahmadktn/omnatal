import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, FontFamily, Spacing } from '@/constants/theme';
import { moderateScale, maxContentWidth } from '@/constants/responsive';
import { Heart } from 'lucide-react-native';

export default function SplashScreen() {
  const router = useRouter();

  // Animation refs
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.85)).current;
  const taglineOpacity = useRef(new Animated.Value(0)).current;
  const taglineY = useRef(new Animated.Value(12)).current;
  const dot1Width = useRef(new Animated.Value(8)).current;
  const dot2Opacity = useRef(new Animated.Value(0.3)).current;
  const dot3Opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    // Logo entrance
    Animated.parallel([
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 700,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 6,
        tension: 80,
        useNativeDriver: true,
      }),
    ]).start();

    // Tagline fades in slightly after
    setTimeout(() => {
      Animated.parallel([
        Animated.timing(taglineOpacity, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(taglineY, {
          toValue: 0,
          duration: 500,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]).start();
    }, 400);

    // Animate loading dots
    setTimeout(() => {
      Animated.loop(
        Animated.sequence([
          Animated.parallel([
            Animated.timing(dot1Width, { toValue: 24, duration: 300, useNativeDriver: false }),
            Animated.timing(dot2Opacity, { toValue: 0.3, duration: 300, useNativeDriver: true }),
            Animated.timing(dot3Opacity, { toValue: 0.3, duration: 300, useNativeDriver: true }),
          ]),
          Animated.parallel([
            Animated.timing(dot1Width, { toValue: 8, duration: 300, useNativeDriver: false }),
            Animated.timing(dot2Opacity, { toValue: 1, duration: 300, useNativeDriver: true }),
            Animated.timing(dot3Opacity, { toValue: 0.3, duration: 300, useNativeDriver: true }),
          ]),
          Animated.parallel([
            Animated.timing(dot1Width, { toValue: 8, duration: 300, useNativeDriver: false }),
            Animated.timing(dot2Opacity, { toValue: 0.3, duration: 300, useNativeDriver: true }),
            Animated.timing(dot3Opacity, { toValue: 1, duration: 300, useNativeDriver: true }),
          ]),
        ])
      ).start();
    }, 600);

    // Navigate away
    const timer = setTimeout(() => {
      router.replace('/role-select');
    }, 2700);

    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.mainContent}>
        {/* Decorative background blobs */}
        <View style={styles.circleTop} />
        <View style={styles.circleBottom} />
        <View style={styles.circleMid} />

        {/* Logo */}
        <Animated.View
          style={[
            styles.logoContainer,
            { opacity: logoOpacity, transform: [{ scale: logoScale }] },
          ]}
        >
          <View style={styles.logoIconOuter}>
            <View style={styles.logoIconInner}>
              <Heart size={moderateScale(44)} color={Colors.primary} fill={Colors.primary} />
            </View>
          </View>
          <Text style={styles.wordmark}>Omnatal</Text>
          <Animated.Text
            style={[
              styles.tagline,
              { opacity: taglineOpacity, transform: [{ translateY: taglineY }] },
            ]}
          >
            Your pregnancy companion
          </Animated.Text>
        </Animated.View>

        {/* Bottom dots + label */}
        <View style={styles.bottom}>
          <View style={styles.dotsContainer}>
            <Animated.View style={[styles.dot, { width: dot1Width, backgroundColor: Colors.surface }]} />
            <Animated.View style={[styles.dot, { opacity: dot2Opacity }]} />
            <Animated.View style={[styles.dot, { opacity: dot3Opacity }]} />
          </View>
          <Text style={styles.poweredBy}>Powered by AI  •  Offline First</Text>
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
  circleMid: {
    position: 'absolute',
    top: '30%',
    left: moderateScale(-120),
    width: moderateScale(240),
    height: moderateScale(240),
    borderRadius: moderateScale(120),
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  logoContainer: {
    alignItems: 'center',
    gap: moderateScale(Spacing.md),
  },
  logoIconOuter: {
    width: moderateScale(120),
    height: moderateScale(120),
    borderRadius: moderateScale(60),
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: moderateScale(Spacing.sm),
  },
  logoIconInner: {
    width: moderateScale(84),
    height: moderateScale(84),
    borderRadius: moderateScale(42),
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
    alignItems: 'center',
  },
  dot: {
    width: moderateScale(8),
    height: moderateScale(8),
    borderRadius: moderateScale(4),
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  poweredBy: {
    fontFamily: FontFamily.regular,
    fontSize: moderateScale(12),
    color: 'rgba(255,255,255,0.5)',
    letterSpacing: moderateScale(1),
  },
});
