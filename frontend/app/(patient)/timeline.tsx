// app/(patient)/timeline.tsx

import React, { memo, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { RiskPill } from '@/components/ui/RiskPill';
import { Card } from '@/components/ui/Card';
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
import { BottomTabBar } from '@/components/ui/BottomTabBar';
import { usePatientStore } from '@/store/patientStore';
import { useAuthStore } from '@/store/authStore';
import { patientService } from '@/services/patientService';

const { width } = Dimensions.get('window');

const EVENTS = [
  { id: '1', type: 'checkin', icon: '🎙', title: 'Voice Check-in', summary: 'Reported fatigue and foot swelling', level: 'watch' as RiskLevel, time: 'Today, 10:30 AM' },
  { id: '2', type: 'bp_scan', icon: '💓', title: 'BP Scan', summary: '128/82 mmHg · HR 88 bpm', level: 'watch' as RiskLevel, time: 'Today, 9:14 AM' },
  { id: '3', type: 'anemia_scan', icon: '👁', title: 'Anemia Scan', summary: 'Normal — No anemia detected', level: 'low' as RiskLevel, time: 'Yesterday, 3:00 PM' },
  { id: '4', type: 'clinical', icon: '🏥', title: 'CHW Clinical Reading', summary: 'BP 120/78 · Weight 72kg', level: 'low' as RiskLevel, time: '2 days ago' },
  { id: '5', type: 'checkin', icon: '💬', title: 'Chat Check-in', summary: 'Feeling well, no major concerns', level: 'low' as RiskLevel, time: '3 days ago' },
  { id: '6', type: 'risk_change', icon: '📊', title: 'Risk Level Changed', summary: 'Low Risk → Watch', level: 'watch' as RiskLevel, time: '4 days ago' },
];

const CHART_POINTS = [
  { week: 16, level: 0 },
  { week: 17, level: 0 },
  { week: 18, level: 1 },
  { week: 19, level: 0 },
  { week: 20, level: 1 },
  { week: 21, level: 1 },
];

const RiskChart = memo(() => {
  const chartWidth = width - Spacing.base * 2 - Spacing.xl * 2;
  const chartHeight = 80;
  const bandHeight = chartHeight / 3;

  const points = CHART_POINTS.map((p, i) => {
    const x = (i / (CHART_POINTS.length - 1)) * chartWidth;
    const y = chartHeight - (p.level / 2) * chartHeight - bandHeight / 2;
    return { x, y, ...p };
  });

  const pathD = points.map((p, i) =>
    `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`
  ).join(' ');

  return (
    <View>
      <svg width={chartWidth} height={chartHeight + 24} style={{ overflow: 'visible' }}>
        {/* Risk bands */}
        <rect x={0} y={0} width={chartWidth} height={bandHeight}
          fill={Colors.danger} opacity={0.08} rx={4} />
        <rect x={0} y={bandHeight} width={chartWidth} height={bandHeight}
          fill={Colors.warning} opacity={0.08} />
        <rect x={0} y={bandHeight * 2} width={chartWidth} height={bandHeight}
          fill={Colors.success} opacity={0.08} rx={4} />

        {/* Labels */}
        <text x={chartWidth + 4} y={bandHeight / 2 + 4}
          fontSize={9} fill={Colors.danger} fontFamily="Inter_500Medium">ACT</text>
        <text x={chartWidth + 4} y={bandHeight * 1.5 + 4}
          fontSize={9} fill={Colors.warning} fontFamily="Inter_500Medium">WATCH</text>
        <text x={chartWidth + 4} y={bandHeight * 2.5 + 4}
          fontSize={9} fill={Colors.success} fontFamily="Inter_500Medium">LOW</text>

        {/* Line */}
        <path d={pathD} fill="none" stroke={Colors.primary}
          strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />

        {/* Points */}
        {points.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={5}
            fill={p.level === 0 ? Colors.success : p.level === 1 ? Colors.warning : Colors.danger}
            stroke={Colors.surface} strokeWidth={2} />
        ))}

        {/* Week labels */}
        {points.map((p, i) => (
          <text key={i} x={p.x} y={chartHeight + 16}
            textAnchor="middle" fontSize={10}
            fill={Colors.textMuted} fontFamily="Inter_400Regular">
            W{p.week}
          </text>
        ))}
      </svg>
    </View>
  );
});

export default function TimelineScreen() {
  const { timelineEvents } = usePatientStore();
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(!timelineEvents.length);

  useEffect(() => {
    if (!user?.id) return;
    const init = async () => {
      try {
        await patientService.loadLocalData(user.id);
      } catch (e) {
        console.error('Error loading timeline:', e);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [user?.id]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Timeline</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Chart */}
        <Card style={styles.chartCard}>
          <Text style={styles.chartTitle}>Risk by Week</Text>
          <RiskChart />
        </Card>

        {/* Events */}
        <Text style={styles.sectionLabel}>Activity Feed</Text>
        <View style={styles.feed}>
          {loading ? (
            <ActivityIndicator size="small" color={Colors.primary} style={{ marginTop: 20 }} />
          ) : timelineEvents.length === 0 ? (
            <Text style={{ textAlign: 'center', color: Colors.textMuted, marginTop: 40 }}>
              No activity recorded yet.
            </Text>
          ) : (
            timelineEvents.map((event, i) => {
              const colors = getRiskColors(event.riskLevel);
              return (
                <View key={event.id || i} style={styles.eventRow}>
                  <View style={styles.eventLine}>
                    <View style={[styles.eventDot, { backgroundColor: colors.color }]} />
                    {i < timelineEvents.length - 1 && <View style={styles.eventConnector} />}
                  </View>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    style={styles.eventCard}
                  >
                    <View style={styles.eventHeader}>
                      <Text style={styles.eventIcon}>
                        {event.type === 'checkin' ? '🎙' : event.type === 'bp_scan' ? '💓' : event.type === 'anemia_scan' ? '👁' : event.type === 'clinical' ? '🏥' : '📊'}
                      </Text>
                      <View style={styles.eventText}>
                        <Text style={styles.eventTitle}>{event.title}</Text>
                        <Text style={styles.eventTime}>{new Date(event.timestamp).toLocaleString()}</Text>
                      </View>
                      <RiskPill level={event.riskLevel} size="sm" />
                    </View>
                    <Text style={styles.eventSummary}>{event.summary}</Text>
                  </TouchableOpacity>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>

      <BottomTabBar active="timeline" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    paddingHorizontal: Spacing.base,
    paddingTop: Platform.OS === 'web' ? Spacing.lg : 52,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitle: { fontFamily: FontFamily.bold, fontSize: FontSize.xl, color: Colors.textPrimary },
  scroll: { flex: 1 },
  content: { padding: Spacing.base, gap: Spacing.base, paddingBottom: Spacing.xxxl },
  chartCard: { gap: Spacing.md, overflow: 'visible' },
  chartTitle: { fontFamily: FontFamily.semiBold, fontSize: FontSize.base, color: Colors.textPrimary },
  sectionLabel: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginTop: Spacing.sm,
  },
  feed: { gap: 0 },
  eventRow: { flexDirection: 'row', gap: Spacing.md },
  eventLine: { alignItems: 'center', width: 20 },
  eventDot: { width: 12, height: 12, borderRadius: 6, marginTop: Spacing.md },
  eventConnector: { flex: 1, width: 2, backgroundColor: Colors.border, marginTop: 2 },
  eventCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.card,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    gap: Spacing.xs,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  eventHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  eventIcon: { fontSize: 22 },
  eventText: { flex: 1 },
  eventTitle: { fontFamily: FontFamily.semiBold, fontSize: FontSize.sm, color: Colors.textPrimary },
  eventTime: { fontFamily: FontFamily.regular, fontSize: FontSize.xs, color: Colors.textMuted },
  eventSummary: { fontFamily: FontFamily.regular, fontSize: FontSize.sm, color: Colors.textMuted },
});
