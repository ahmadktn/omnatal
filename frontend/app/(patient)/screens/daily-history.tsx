// app/(patient)/screens/daily-history.tsx

import React, { useState, useEffect, memo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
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
import { getRiskHistory } from '@/services/riskService';

export default function DailyHistoryScreen() {
  const router = useRouter();
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<number[]>([0]);

  const toggle = useCallback((i: number) => {
    setExpanded(prev =>
      prev.includes(i) ? prev.filter(x => x !== i) : [...prev, i]
    );
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await getRiskHistory();
        const list = Array.isArray(data) ? data : [];

        // Group by date and map to UI format
        const mapped = list.map((item: any, i: number) => ({
          date: item.created_at
            ? new Date(item.created_at).toLocaleDateString('en-GB', {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
              })
            : `Day ${i + 1}`,
          level: item.level === 'red' 
            ? 'act_now' 
            : item.level === 'yellow' || item.level === 'orange'
              ? 'watch' 
              : 'low',
          checkin: {
            type: 'voice',
            summary: item.explanation ?? 'Risk evaluated',
          },
          bp: null,
          anemia: null,
          chwNote: null,
        }));
        setHistory(mapped);
      } catch {
        setHistory([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return (
    <View style={{ flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: Colors.background }}>
      <ActivityIndicator 
        color={Colors.primary} size="large" />
      <Text style={{
        marginTop: 12,
        color: Colors.textMuted,
        fontFamily: FontFamily.regular,
        fontSize: FontSize.base }}>
        Loading history...
      </Text>
    </View>
  );

  if (!loading && history.length === 0) return (
    <View style={{ flex: 1,
      backgroundColor: Colors.background }}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.canGoBack()
            ? router.back()
            : router.replace(Routes.home as any)}
          style={styles.backBtn}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          Daily History
        </Text>
        <View style={{ width: 40 }} />
      </View>
      <View style={{ flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 32, gap: 16 }}>
        <Text style={{ fontSize: 64 }}>📋</Text>
        <Text style={{
          fontFamily: FontFamily.bold,
          fontSize: FontSize.xl,
          color: Colors.textPrimary,
          textAlign: 'center' }}>
          No history yet
        </Text>
        <Text style={{
          fontFamily: FontFamily.regular,
          fontSize: FontSize.base,
          color: Colors.textMuted,
          textAlign: 'center',
          lineHeight: 24 }}>
          Your daily check-ins and health
          readings will appear here
        </Text>
      </View>
    </View>
  );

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
        {history.map((day, i) => {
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