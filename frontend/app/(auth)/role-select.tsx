import React, { memo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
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

const RoleCard = memo(({
  emoji,
  title,
  subtitle,
  onPress,
  accent,
}: {
  emoji: string;
  title: string;
  subtitle: string;
  onPress: () => void;
  accent: string;
}) => (
  <TouchableOpacity
    onPress={onPress}
    activeOpacity={0.85}
    style={[styles.roleCard, { borderColor: accent }]}
  >
    <View style={[styles.roleIconBg, { backgroundColor: accent + '18' }]}>
      <Text style={styles.roleEmoji}>{emoji}</Text>
    </View>
    <View style={styles.roleText}>
      <Text style={styles.roleTitle}>{title}</Text>
      <Text style={styles.roleSubtitle}>{subtitle}</Text>
    </View>
    <View style={[styles.roleArrow, { backgroundColor: accent + '18' }]}>
      <Text style={[styles.arrowText, { color: accent }]}>→</Text>
    </View>
  </TouchableOpacity>
));

export default function RoleSelectScreen() {
  const router = useRouter();

  const goToPatient = useCallback(() => {
    router.push('/(auth)/register-patient');
  }, [router]);

  const goToCHW = useCallback(() => {
    router.push('/(auth)/register-chw');
  }, [router]);

  const goToLogin = useCallback(() => {
    router.push('/(auth)/login');
  }, [router]);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={styles.greeting}>Welcome to</Text>
        <Text style={styles.appName}>Omnatal</Text>
        <Text style={styles.question}>Who are you?</Text>
        <Text style={styles.subQuestion}>
          Choose your role to get started with the right experience
        </Text>
      </View>

      <View style={styles.cardsContainer}>
        <RoleCard
          emoji="🤰"
          title="I am Pregnant"
          subtitle="Track my pregnancy and get risk alerts"
          onPress={goToPatient}
          accent={Colors.primary}
        />
        <RoleCard
          emoji="🏥"
          title="I am a Health Worker"
          subtitle="Monitor and manage my patients"
          onPress={goToCHW}
          accent={Colors.secondary}
        />
      </View>

      <View style={styles.dividerRow}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>or</Text>
        <View style={styles.dividerLine} />
      </View>

      <Text style={styles.footerNote}>
        🔒 Your data is private and encrypted
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.xl,
    paddingTop: Platform.OS === 'web' ? Spacing.xxxl : 80,
    minHeight: '100%',
  },
  header: { marginBottom: Spacing.xxl },
  greeting: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.lg,
    color: Colors.textMuted,
  },
  appName: {
    fontFamily: FontFamily.display,
    fontSize: FontSize.display,
    color: Colors.primary,
    marginBottom: Spacing.xl,
  },
  question: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.xxl,
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
  },
  subQuestion: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.base,
    color: Colors.textMuted,
    lineHeight: 22,
  },
  cardsContainer: {
    gap: Spacing.base,
    marginBottom: Spacing.xl,
  },
  roleCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.card,
    borderWidth: 1.5,
    padding: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.base,
    ...Shadow.md,
  },
  roleIconBg: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleEmoji: { fontSize: 32 },
  roleText: { flex: 1, gap: 4 },
  roleTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
  },
  roleSubtitle: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    lineHeight: 18,
  },
  roleArrow: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowText: {
    fontSize: FontSize.lg,
    fontFamily: FontFamily.bold,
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
    fontSize: FontSize.sm,
    color: Colors.textMuted,
  },
  loginPrompt: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.base,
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
  },
  loginBtnText: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.base,
    color: Colors.primary,
  },
  footerNote: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    textAlign: 'center',
  },
});
