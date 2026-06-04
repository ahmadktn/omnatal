// app/(patient)/screens/daily-history.tsx

import React, { useState, memo, useCallback } from 'react';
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

const HISTORY = [
  {
    date: 'Today, Jun 3',
    level: 'watch' as RiskLevel,
    checkin: { type: 'voice', summary: 'Reported fatigue and foot swelling' },
    bp: { value: '128/82', hr: '88' },
    anemia: { value: 'Normal' },
    chwNote: null,
    expanded: true,
  },
  {
    date: 'Yesterday, Jun 2',
    level: 'low' as RiskLevel,
    checkin: { type: 'chat', summary: 'Feeling well, mild back pain' },
    bp: { value: '118/76', hr: '82' },
    anemia: { value: 'Normal' },
    chwNote: 'BP normal, weight stable at 72kg',
    expanded: false,
  },
  {
    date: 'Jun 1',
    level: 'low' as RiskLevel,
    checkin: { type: 'voice', summary: 'Good energy, no concerns' },
    bp: null,
    anemia: null,
    chwNote: null,
    expanded: false,
  },
  {
    date: 'May 31',
    level: 'watch' as RiskLevel,
    checkin: { type: 'chat', summary: 'Headache, swollen ankles' },
    bp: { value: '132/85', hr: '90' },
    anemia: { value: 'Mild' },
    chwNote: 'Advised rest and increased fluid intake',
    expanded: false,
  },
];

export default function DailyHistoryScreen() {
  const router = useRouter();
  const [expanded, setExpanded] = useState<number[]>([0]);

  const toggle = useCallback((i: number) => {
    setExpanded(prev =>
      prev.includes(i) ? prev.filter(x => x !== i) : [...prev, i]
    );
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.canGoBack() ? router.back() : router.replace(Routes.home as any)}
          style={styles.backBtn}
        >
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Daily History</Text>
        <TouchableOpacity style={styles.monthBtn} activeOpacity={0.7}>
          <Text style={styles.monthBtnText}>June 2025 ▾</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {HISTORY.map((day, i) => {
          const isExpanded = expanded.includes(i);
          const colors = getRiskColors(day.level);

          return (
            <View key={i} style={styles.dayCard}>
              {/* Day Header */}
              <TouchableOpacity
                onPress={() => toggle(i)}
                activeOpacity={0.8}
                style={styles.dayHeader}
              >
                <View style={styles.dayHeaderLeft}>
                  <Text style={styles.dayDate}>{day.date}</Text>
                  <RiskPill level={day.level} size="sm" />
                </View>
                <Text style={styles.expandIcon}>{isExpanded ? '▴' : '▾'}</Text>
              </TouchableOpacity>

              {/* Expanded Content */}
              {isExpanded && (
                <View style={styles.dayContent}>
                  {/* Check-in */}
                  <View style={styles.dayRow}>
                    <Text style={styles.dayRowIcon}>
                      {day.checkin.type === 'voice' ? '🎙' : '💬'}
                    </Text>
                    <View style={styles.dayRowText}>
                      <Text style={styles.dayRowTitle}>
                        {day.checkin.type === 'voice' ? 'Voice' : 'Chat'} Check-in
                      </Text>
                      <Text style={styles.dayRowSub}>{day.checkin.summary}</Text>
                    </View>
                  </View>

                  {/* BP */}
                  {day.bp && (
                    <View style={styles.dayRow}>
                      <Text style={styles.dayRowIcon}>💓</Text>
                      <View style={styles.dayRowText}>
                        <Text style={styles.dayRowTitle}>Blood Pressure</Text>
                        <Text style={styles.dayRowSub}>
                          {day.bp.value} mmHg · HR {day.bp.hr} bpm
                        </Text>
                      </View>
                    </View>
                  )}

                  {/* Anemia */}
                  {day.anemia && (
                    <View style={styles.dayRow}>
                      <Text style={styles.dayRowIcon}>👁</Text>
                      <View style={styles.dayRowText}>
                        <Text style={styles.dayRowTitle}>Anemia Scan</Text>
                        <Text style={styles.dayRowSub}>{day.anemia.value}</Text>
                      </View>
                    </View>
                  )}

                  {/* CHW Note */}
                  {day.chwNote && (
                    <View style={[styles.dayRow, styles.chwNote]}>
                      <Text style={styles.dayRowIcon}>🏥</Text>
                      <View style={styles.dayRowText}>
                        <Text style={styles.dayRowTitle}>CHW Note</Text>
                        <Text style={styles.dayRowSub}>{day.chwNote}</Text>
                      </View>
                    </View>
                  )}

                  {/* No data */}
                  {!day.bp && !day.anemia && !day.chwNote && (
                    <Text style={styles.noData}>No scans recorded this day</Text>
                  )}
                </View>
              )}
            </View>
          );
        })}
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
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: Spacing.sm,
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  backText: { fontSize: 24, color: Colors.primary },
  headerTitle: { flex: 1, fontFamily: FontFamily.semiBold, fontSize: FontSize.md, color: Colors.textPrimary },
  monthBtn: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.pill,
  },
  monthBtnText: { fontFamily: FontFamily.medium, fontSize: FontSize.sm, color: Colors.primary },
  scroll: { flex: 1 },
  content: { padding: Spacing.base, gap: Spacing.md, paddingBottom: Spacing.xxxl },
  dayCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.card,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.base,
  },
  dayHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  dayDate: { fontFamily: FontFamily.semiBold, fontSize: FontSize.base, color: Colors.textPrimary },
  expandIcon: { fontSize: 12, color: Colors.textMuted },
  dayContent: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    padding: Spacing.base,
    gap: Spacing.md,
  },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  dayRowIcon: { fontSize: 20, marginTop: 2 },
  dayRowText: { flex: 1 },
  dayRowTitle: { fontFamily: FontFamily.semiBold, fontSize: FontSize.sm, color: Colors.textPrimary },
  dayRowSub: { fontFamily: FontFamily.regular, fontSize: FontSize.sm, color: Colors.textMuted, marginTop: 2 },
  chwNote: {
    backgroundColor: Colors.secondaryLight,
    borderRadius: Radius.sm,
    padding: Spacing.sm,
  },
  noData: { fontFamily: FontFamily.regular, fontSize: FontSize.sm, color: Colors.textMuted, textAlign: 'center', paddingVertical: Spacing.sm },
});