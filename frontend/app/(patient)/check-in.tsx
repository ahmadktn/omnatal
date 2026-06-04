// app/(patient)/check-in.tsx

import React, { memo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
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
import { Routes } from '@/constants/routes';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { BottomTabBar } from '@/components/ui/BottomTabBar';

const CheckInCard = memo(({
  emoji,
  title,
  subtitle,
  tag,
  accent,
  onPress,
}: {
  emoji: string;
  title: string;
  subtitle: string;
  tag?: string;
  accent: string;
  onPress: () => void;
}) => (
  <TouchableOpacity
    onPress={onPress}
    activeOpacity={0.8}
    style={[styles.card, { borderColor: accent + '30', backgroundColor: accent + '08' }]}
  >
    <View style={[styles.cardIconBg, { backgroundColor: accent + '15' }]}>
      <Text style={styles.cardEmoji}>{emoji}</Text>
    </View>
    <View style={styles.cardText}>
      <View style={styles.cardTitleRow}>
        <Text style={[styles.cardTitle, { color: Colors.textPrimary }]}>{title}</Text>
        {tag && (
          <View style={[styles.tag, { backgroundColor: accent }]}>
            <Text style={styles.tagText}>{tag}</Text>
          </View>
        )}
      </View>
      <Text style={styles.cardSub}>{subtitle}</Text>
    </View>
    <Text style={[styles.arrow, { color: accent }]}>→</Text>
  </TouchableOpacity>
));

export default function CheckInScreen() {
  const router = useRouter();

  const goVoice = useCallback(() => {
    router.push(Routes.voiceCheckIn as any);
  }, [router]);

  const goChat = useCallback(() => {
    router.push(Routes.chatCheckIn as any);
  }, [router]);

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Daily Check-in"
        showBack={false}
      />
      <View style={styles.content}>
        <Text style={styles.heading}>How do you want to{'\n'}check in today?</Text>
        <Text style={styles.sub}>
          Amara will ask about how you're feeling and flag any concerns
        </Text>

        <View style={styles.cards}>
          <CheckInCard
            emoji="🎙"
            title="Voice"
            subtitle="Talk to Amara, your AI voice assistant. Hands-free and natural."
            tag="Recommended"
            accent={Colors.primary}
            onPress={goVoice}
          />
          <CheckInCard
            emoji="💬"
            title="Chat"
            subtitle="Message back and forth with an AI assistant at your own pace."
            accent={Colors.secondary}
            onPress={goChat}
          />
        </View>

        <View style={styles.infoBox}>
          <Text style={styles.infoText}>
            💡 Check-ins take about 2–3 minutes. Your responses are used to update your risk score.
          </Text>
        </View>
      </View>
      <BottomTabBar active="check-in" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { flex: 1, padding: Spacing.xl, gap: Spacing.xxl, justifyContent: 'center' },
  heading: {
    fontFamily: FontFamily.display,
    fontSize: FontSize.display,
    color: Colors.textPrimary,
    lineHeight: 44,
  },
  sub: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.md,
    color: Colors.textMuted,
    lineHeight: 24,
  },
  cards: { gap: Spacing.lg, marginTop: Spacing.lg },
  card: {
    borderRadius: Radius.card,
    borderWidth: 1.5,
    padding: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
    ...Shadow.lg,
  },
  cardIconBg: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.md,
  },
  cardEmoji: { fontSize: 32 },
  cardText: { flex: 1, gap: 6 },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  cardTitle: { fontFamily: FontFamily.semiBold, fontSize: FontSize.lg, color: Colors.textPrimary },
  tag: { paddingHorizontal: Spacing.md, paddingVertical: 4, borderRadius: Radius.pill },
  tagText: { fontFamily: FontFamily.bold, fontSize: FontSize.xs, color: Colors.surface },
  cardSub: { fontFamily: FontFamily.regular, fontSize: FontSize.base, color: Colors.textMuted, lineHeight: 20 },
  arrow: { fontSize: 24, fontFamily: FontFamily.bold },
  infoBox: {
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.card,
    padding: Spacing.base,
    marginTop: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.primary + '30',
  },
  infoText: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
    color: Colors.primary,
    lineHeight: 20,
  },
});
