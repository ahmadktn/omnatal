// app/(patient)/timeline.tsx

import React, { memo, useState, useEffect, useCallback } from 'react';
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
import { useRouter, useFocusEffect } from 'expo-router';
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
import { getRiskHistory } from '@/services/riskService';
import { BarChart2, TrendingUp, Mic, Sparkles } from 'lucide-react-native';
import { SkeletonCard } from '@/components/ui/SkeletonLoader';
import Svg, { Rect, Text as SvgText, Path, Circle } from 'react-native-svg';
import { formatDate } from '@/utils/date';

const { width } = Dimensions.get('window');

const RiskChart = memo(({ points }: { points: any[] }) => {
  if (!points || points.length < 2) {
    return (
      <View style={{ 
        height: 88,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: Colors.background,
        borderRadius: 12 }}>
        <Text style={{
          fontFamily: FontFamily.regular,
          fontSize: FontSize.sm,
          color: Colors.textMuted }}>
          Chart will appear after check-ins
        </Text>
      </View>
    );
  }

  const chartWidth = width - Spacing.base * 2 - Spacing.xl * 2;
  const chartHeight = 80;
  const bandHeight = chartHeight / 3;

  const chartPoints = points.map((p, i) => {
    const x = points.length > 1 ? (i / (points.length - 1)) * chartWidth : chartWidth / 2;
    const y = chartHeight - (p.level / 2) * chartHeight - bandHeight / 2;
    return { x, y, ...p };
  });

  const pathD = chartPoints.length > 0
    ? chartPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')
    : '';

  return (
    <View>
      <Svg width={chartWidth} height={chartHeight + 24} style={{ overflow: 'visible' }}>
        {/* Risk bands */}
        <Rect x={0} y={0} width={chartWidth} height={bandHeight}
          fill={Colors.danger} opacity={0.08} rx={4} />
        <Rect x={0} y={bandHeight} width={chartWidth} height={bandHeight}
          fill={Colors.warning} opacity={0.08} />
        <Rect x={0} y={bandHeight * 2} width={chartWidth} height={bandHeight}
          fill={Colors.success} opacity={0.08} rx={4} />

        {/* Labels */}
        <SvgText x={chartWidth + 4} y={bandHeight / 2 + 4}
          fontSize={9} fill={Colors.danger} fontFamily="Inter_500Medium">ACT</SvgText>
        <SvgText x={chartWidth + 4} y={bandHeight * 1.5 + 4}
          fontSize={9} fill={Colors.warning} fontFamily="Inter_500Medium">WATCH</SvgText>
        <SvgText x={chartWidth + 4} y={bandHeight * 2.5 + 4}
          fontSize={9} fill={Colors.success} fontFamily="Inter_500Medium">LOW</SvgText>

        {/* Line */}
        <Path d={pathD} fill="none" stroke={Colors.primary}
          strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />

        {/* Points */}
        {chartPoints.map((p, i) => (
          <Circle key={i} cx={p.x} cy={p.y} r={5}
            fill={p.level === 0 ? Colors.success : p.level === 1 ? Colors.warning : Colors.danger}
            stroke={Colors.surface} strokeWidth={2} />
        ))}

        {/* Week labels */}
        {chartPoints.map((p, i) => (
          <SvgText key={i} x={p.x} y={chartHeight + 16}
            textAnchor="middle" fontSize={10}
            fill={Colors.textMuted} fontFamily="Inter_400Regular">
            W{p.week}
          </SvgText>
        ))}
      </Svg>
    </View>
  );
});

export default function TimelineScreen() {
  const [events, setEvents] = useState<any[]>([]);
  const [chartData, setChartData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const mapLevel = (level: string) => {
    if (level === 'red') return 'act_now';
    if (level === 'yellow' || level === 'orange') return 'watch';
    return 'low';
  };

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const load = async () => {
        try {
          const history = await getRiskHistory();
          const data = Array.isArray(history) ? history : [];
          
          // Map to timeline events
          const mapped = data.map((item: any, i: number) => {
            return {
              id: item.id ?? i.toString(),
              type: 'risk_change',
              title: 'Risk Evaluation',
              summary: item.explanation ?? 'Risk level updated',
              level: mapLevel(item.level ?? 'green'),
              time: formatDate(item.created_at),
            };
          });
          if (active) {
            setEvents(mapped);
          }

          // Map to chart points
          const chart = data
            .slice(0, 6)
            .reverse()
            .map((item: any, i: number) => ({
              week: item.gestational_week ?? (20 + i),
              level: item.level === 'red' ? 2 : item.level === 'yellow' ? 1 : 0,
              color: item.level === 'red' 
                ? Colors.danger
                : item.level === 'yellow'
                  ? Colors.warning
                  : Colors.success,
            }));
          if (active) {
            setChartData(
              chart.length > 0 ? chart : []
            );
          }
        } catch {
          if (active) {
            setEvents([]);
            setChartData([]);
          }
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      };
      load();
      return () => {
        active = false;
      };
    }, [])
  );

  if (loading) return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <View style={styles.header}><Text style={styles.headerTitle}>My Timeline</Text></View>
      <View style={{ padding: Spacing.base, gap: Spacing.base }}>
        <SkeletonCard />
        <SkeletonCard style={{ opacity: 0.6 }} />
      </View>
    </View>
  );

  if (!loading && events.length === 0) return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Timeline</Text>
      </View>
  
      <View style={styles.emptyState}>
        {/* Illustrated icon cluster */}
        <View style={styles.emptyIconCluster}>
          <View style={styles.emptyIconOuter}>
            <View style={styles.emptyIconInner}>
              <TrendingUp size={40} color={Colors.primary} strokeWidth={1.5} />
            </View>
          </View>
          <View style={styles.emptyIconBadge}>
            <Sparkles size={16} color={Colors.surface} strokeWidth={2} />
          </View>
        </View>

        <Text style={styles.emptyTitle}>Your story starts here</Text>
        <Text style={styles.emptyBody}>
          Your risk evaluations and check-ins will appear here after your first conversation with Amara.
        </Text>

        {/* CTA hint */}
        <View style={styles.emptyCTA}>
          <View style={styles.emptyCTAIcon}>
            <Mic size={18} color={Colors.primary} />
          </View>
          <Text style={styles.emptyCTAText}>Tap Check-in below to get started</Text>
        </View>
      </View>
    </View>
  );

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
          <RiskChart points={chartData} />
        </Card>

        {/* Events */}
        <Text style={styles.sectionLabel}>Activity Feed</Text>
        <View style={styles.feed}>
          {events.length === 0 ? (
             <Text style={styles.noData}>No health history available yet.</Text>
          ) : (
            events.map((event, i) => {
              const colors = getRiskColors(event.level);
              return (
                <View key={event.id} style={styles.eventRow}>
                  <View style={styles.eventLine}>
                    <View style={[styles.eventDot, { backgroundColor: colors.color }]} />
                    {i < events.length - 1 && <View style={styles.eventConnector} />}
                  </View>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    style={styles.eventCard}
                  >
                    <View style={styles.eventHeader}>
                      <View style={styles.eventIconWrap}>
                        <BarChart2 size={18} color={Colors.primary} strokeWidth={1.8} />
                      </View>
                      <View style={styles.eventText}>
                        <Text style={styles.eventTitle}>{event.title}</Text>
                        <Text style={styles.eventTime}>{event.time}</Text>
                      </View>
                      <RiskPill level={event.level} size="sm" />
                    </View>
                    <Text style={styles.eventSummary}>{event.summary}</Text>
                  </TouchableOpacity>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    paddingHorizontal: Spacing.base,
    paddingTop: Platform.OS === 'web' ? Spacing.lg : 52,
    paddingBottom: Spacing.md,
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(243, 244, 246, 0.8)',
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
  eventIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eventText: { flex: 1 },
  eventTitle: { fontFamily: FontFamily.semiBold, fontSize: FontSize.sm, color: Colors.textPrimary },
  eventTime: { fontFamily: FontFamily.regular, fontSize: FontSize.xs, color: Colors.textMuted },
  eventSummary: { fontFamily: FontFamily.regular, fontSize: FontSize.sm, color: Colors.textMuted },
  noData: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: Spacing.xl,
  },
  // Empty state
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    gap: Spacing.lg,
  },
  emptyIconCluster: {
    position: 'relative',
    width: 120,
    height: 120,
    marginBottom: Spacing.sm,
  },
  emptyIconOuter: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIconInner: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.border,
  },
  emptyIconBadge: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.surface,
  },
  emptyTitle: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.xl,
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  emptyBody: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.base,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 24,
  },
  emptyCTA: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: Radius.pill,
    marginTop: Spacing.md,
  },
  emptyCTAIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCTAText: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.sm,
    color: Colors.primary,
  },
});
