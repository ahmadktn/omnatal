// app/(patient)/screens/risk-detail.tsx

import React, { memo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { RiskPill } from '@/components/ui/RiskPill';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import {
  Colors,
  FontFamily,
  FontSize,
  Spacing,
  Radius,
  getRiskColors,
} from '@/constants/theme';
import { Routes } from '@/constants/routes';
import { RiskLevel } from '@/types';

const MOCK_RISK = {
  level: 'watch' as RiskLevel,
  timestamp: 'Today at 10:30 AM',
  summary: 'Your recent check-in and BP readings suggest a need for closer monitoring. Your blood pressure is slightly elevated and you reported swelling in your hands and feet.',
  factors: [
    { icon: '💓', label: 'BP slightly elevated', detail: '128/82 mmHg' },
    { icon: '🦶', label: 'Reported foot swelling', detail: 'Both feet' },
    { icon: '✋', label: 'Hand swelling reported', detail: 'Mild' },
    { icon: '😴', label: 'Fatigue reported', detail: 'Ongoing' },
  ],
  history: [
    { level: 'watch' as RiskLevel, label: 'Watch', date: 'Today' },
    { level: 'low' as RiskLevel, label: 'Low Risk', date: 'Yesterday' },
    { level: 'low' as RiskLevel, label: 'Low Risk', date: '2 days ago' },
    { level: 'watch' as RiskLevel, label: 'Watch', date: '3 days ago' },
    { level: 'low' as RiskLevel, label: 'Low Risk', date: '4 days ago' },
  ],
};

const ADVICE = {
  low: {
    color: Colors.success,
    bg: Colors.riskLow,
    icon: '✅',
    text: 'You are doing great! Continue your daily check-ins and stay hydrated. Your next ANC visit is on Friday.',
  },
  watch: {
    color: Colors.warning,
    bg: Colors.riskWatch,
    icon: '⚠️',
    text: 'Monitor your blood pressure daily. Rest more, reduce salt intake, and elevate your feet when sitting. Contact your health worker if symptoms worsen.',
  },
  act_now: {
    color: Colors.danger,
    bg: Colors.riskActNow,
    icon: '🚨',
    text: 'Your symptoms require immediate attention. Please call your health worker or go to the nearest clinic now.',
  },
};

export default function RiskDetailScreen() {
  const router = useRouter();
  const riskColors = getRiskColors(MOCK_RISK.level);
  const advice = ADVICE[MOCK_RISK.level];

  const handleShare = useCallback(() => {}, []);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: riskColors.bg }]}>
        <TouchableOpacity
          onPress={() => router.canGoBack() ? router.back() : router.replace(Routes.home as any)}
          style={styles.backBtn}
        >
          <Text style={[styles.backText, { color: riskColors.text }]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: riskColors.text }]}>
          Risk Detail
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero */}
        <View style={[styles.hero, { backgroundColor: riskColors.bg }]}>
          <RiskPill level={MOCK_RISK.level} size="lg" />
          <Text style={styles.timestamp}>{MOCK_RISK.timestamp}</Text>
        </View>

        {/* Summary */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>What this means</Text>
          <Text style={styles.summaryText}>{MOCK_RISK.summary}</Text>
        </Card>

        {/* Factors */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Why you got this score</Text>
          <View style={styles.factors}>
            {MOCK_RISK.factors.map((f, i) => (
              <View key={i} style={styles.factorRow}>
                <Text style={styles.factorIcon}>{f.icon}</Text>
                <View style={styles.factorText}>
                  <Text style={styles.factorLabel}>{f.label}</Text>
                  <Text style={styles.factorDetail}>{f.detail}</Text>
                </View>
              </View>
            ))}
          </View>
        </Card>

        {/* Advice */}
        <Card style={{ ...styles.section, backgroundColor: advice.bg }} variant="flat">
          <Text style={styles.adviceIcon}>{advice.icon}</Text>
          <Text style={[styles.adviceText, { color: advice.color }]}>
            {advice.text}
          </Text>
          {MOCK_RISK.level === 'act_now' && (
            <Button
              label="📞 Call Health Worker"
              onPress={() => {}}
              variant="danger"
              fullWidth
              style={{ marginTop: Spacing.md }}
            />
          )}
        </Card>

        {/* History */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Risk History</Text>
          <View style={styles.history}>
            {MOCK_RISK.history.map((h, i) => {
              const hColors = getRiskColors(h.level);
              return (
                <View key={i} style={styles.historyRow}>
                  <View style={[styles.historyDot, { backgroundColor: hColors.color }]} />
                  <Text style={styles.historyDate}>{h.date}</Text>
                  <RiskPill level={h.level} size="sm" />
                </View>
              );
            })}
          </View>
        </Card>

        {/* Share */}
        <Button
          label="📤 Share with my health worker"
          onPress={handleShare}
          variant="outline"
          fullWidth
          style={{ marginBottom: Spacing.xxxl }}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.base,
    paddingTop: Platform.OS === 'web' ? Spacing.lg : 52,
    paddingBottom: Spacing.md,
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  backText: { fontSize: 24 },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.md,
  },
  scroll: { flex: 1 },
  content: { gap: Spacing.md, paddingBottom: Spacing.xxxl },
  hero: {
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.sm,
    paddingBottom: Spacing.xxl,
  },
  timestamp: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
    color: Colors.textMuted,
  },
  section: { marginHorizontal: Spacing.base, gap: Spacing.md },
  sectionTitle: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.base,
    color: Colors.textPrimary,
  },
  summaryText: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.base,
    color: Colors.textMuted,
    lineHeight: 24,
  },
  factors: { gap: Spacing.md },
  factorRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  factorIcon: { fontSize: 24, width: 36 },
  factorText: { flex: 1 },
  factorLabel: { fontFamily: FontFamily.medium, fontSize: FontSize.base, color: Colors.textPrimary },
  factorDetail: { fontFamily: FontFamily.regular, fontSize: FontSize.sm, color: Colors.textMuted },
  adviceIcon: { fontSize: 36, textAlign: 'center' },
  adviceText: { fontFamily: FontFamily.medium, fontSize: FontSize.base, lineHeight: 24 },
  history: { gap: Spacing.md },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  historyDot: { width: 10, height: 10, borderRadius: 5 },
  historyDate: { fontFamily: FontFamily.regular, fontSize: FontSize.sm, color: Colors.textMuted, flex: 1 },
});