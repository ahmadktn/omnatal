import React, { memo, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Colors,
  FontFamily,
  FontSize,
  Spacing,
  Radius,
  Shadow,
} from '@/constants/theme';
import { moderateScale, responsivePadding } from '@/constants/responsive';
import { Baby, Stethoscope, ChevronRight, Lock } from 'lucide-react-native';

// ── Role Card ────────────────────────────────────────────────
const RoleCard = memo(({
  Icon,
  title,
  subtitle,
  onPress,
  accent,
  delay,
}: {
  Icon: any;
  title: string;
  subtitle: string;
  onPress: () => void;
  accent: string;
  delay: number;
}) => {
  const slideAnim = useRef(new Animated.Value(40)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 500,
        delay,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        friction: 7,
        tension: 80,
        delay,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <Animated.View
      style={{ opacity: opacityAnim, transform: [{ translateY: slideAnim }] }}
    >
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.82}
        style={[styles.roleCard, { borderColor: accent + '60' }]}
      >
        <View style={[styles.roleIconBg, { backgroundColor: accent + '14' }]}>
          <Icon size={moderateScale(30)} color={accent} strokeWidth={1.8} />
        </View>
        <View style={styles.roleText}>
          <Text style={styles.roleTitle}>{title}</Text>
          <Text style={styles.roleSubtitle}>{subtitle}</Text>
        </View>
        <View style={[styles.roleArrow, { backgroundColor: accent + '14' }]}>
          <ChevronRight size={moderateScale(20)} color={accent} strokeWidth={2.5} />
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
});

// ── Screen ────────────────────────────────────────────────────
export default function RoleSelectScreen() {
  const router = useRouter();

  const headerOpacity = useRef(new Animated.Value(0)).current;
  const headerY = useRef(new Animated.Value(-20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(headerOpacity, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(headerY, {
        toValue: 0,
        friction: 7,
        tension: 60,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const goToPatient = useCallback(() => {
    router.push('/register-patient');
  }, [router]);

  const goToCHW = useCallback(() => {
    router.push('/register-chw');
  }, [router]);

  const goToLogin = useCallback(() => {
    router.push('/login');
  }, [router]);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <Animated.View
        style={[
          styles.header,
          { opacity: headerOpacity, transform: [{ translateY: headerY }] },
        ]}
      >
        <View style={styles.brandRow}>
          <View style={styles.brandDot} />
          <Text style={styles.brandLabel}>OMNATAL</Text>
        </View>
        <Text style={styles.question}>Who are you?</Text>
        <Text style={styles.subQuestion}>
          Choose your role to get started with the right experience
        </Text>
      </Animated.View>

      {/* Role Cards */}
      <View style={styles.cardsContainer}>
        <RoleCard
          Icon={Baby}
          title="I am Pregnant"
          subtitle="Track my pregnancy and get risk alerts"
          onPress={goToPatient}
          accent={Colors.primary}
          delay={200}
        />
        <RoleCard
          Icon={Stethoscope}
          title="I am a Health Worker"
          subtitle="Monitor and manage my patients"
          onPress={goToCHW}
          accent={Colors.secondary}
          delay={320}
        />
      </View>

      {/* Divider */}
      <View style={styles.dividerRow}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>or</Text>
        <View style={styles.dividerLine} />
      </View>

      {/* Login */}
      <View style={{ marginBottom: Spacing.xl }}>
        <Text style={styles.loginPrompt}>Already have an account?</Text>
        <TouchableOpacity
          onPress={goToLogin}
          style={styles.loginBtn}
          activeOpacity={0.7}
        >
          <Text style={styles.loginBtnText}>Log In</Text>
        </TouchableOpacity>
      </View>

      {/* Footer */}
      <View style={styles.footerNote}>
        <Lock size={13} color={Colors.textMuted} strokeWidth={2} style={{ marginRight: 5 }} />
        <Text style={styles.footerNoteText}>Your data is private and encrypted</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: responsivePadding,
    paddingTop: Platform.OS === 'web' ? Spacing.xl : 80,
    paddingBottom: 40,
    flexGrow: 1,
  },
  header: { marginBottom: Spacing.xxl },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  brandDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.primary,
  },
  brandLabel: {
    fontFamily: FontFamily.bold,
    fontSize: moderateScale(12),
    color: Colors.primary,
    letterSpacing: 2.5,
  },
  question: {
    fontFamily: FontFamily.bold,
    fontSize: moderateScale(36),
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
    lineHeight: moderateScale(42),
  },
  subQuestion: {
    fontFamily: FontFamily.regular,
    fontSize: moderateScale(16),
    color: Colors.textMuted,
    lineHeight: 24,
  },
  cardsContainer: {
    gap: Spacing.base,
    marginBottom: Spacing.xl,
  },
  roleCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: 1.5,
    padding: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.base,
    ...Shadow.md,
  },
  roleIconBg: {
    width: moderateScale(60),
    height: moderateScale(60),
    borderRadius: moderateScale(18),
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleText: { flex: 1, gap: 4 },
  roleTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: moderateScale(FontSize.md),
    color: Colors.textPrimary,
  },
  roleSubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: moderateScale(FontSize.sm),
    color: Colors.textMuted,
    lineHeight: 18,
  },
  roleArrow: {
    width: moderateScale(36),
    height: moderateScale(36),
    borderRadius: moderateScale(12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  dividerText: {
    fontFamily: FontFamily.regular,
    fontSize: moderateScale(FontSize.sm),
    color: Colors.textMuted,
  },
  loginPrompt: {
    fontFamily: FontFamily.regular,
    fontSize: moderateScale(16),
    color: Colors.textMuted,
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  loginBtn: {
    borderWidth: 1.5,
    borderColor: Colors.primary,
    borderRadius: Radius.pill,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    marginBottom: Spacing.xl,
    minHeight: 52,
    justifyContent: 'center',
  },
  loginBtnText: {
    fontFamily: FontFamily.semiBold,
    fontSize: moderateScale(FontSize.base),
    color: Colors.primary,
    letterSpacing: 0.4,
  },
  footerNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerNoteText: {
    fontFamily: FontFamily.regular,
    fontSize: moderateScale(FontSize.sm),
    color: Colors.textMuted,
    textAlign: 'center',
  },
});
