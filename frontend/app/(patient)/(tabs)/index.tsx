// app/(patient)/(tabs)/index.tsx

import React, { memo, useCallback, useMemo, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Colors,
  FontFamily,
  FontSize,
  Spacing,
  Radius,
  Shadow,
  getRiskColors,
} from '@/constants/theme';
import { useAuthStore } from '@/store/authStore';
import { usePatientStore } from '@/store/patientStore';
import { getLatestRisk, getRiskHistory } from '@/services/riskService';
import { getProfile } from '@/services/patientService';
import { Routes } from '@/constants/routes';
import { RiskLevel } from '@/types';
import { patientService } from '@/services/patientService';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import {
  Bell,
  Mic,
  Activity,
  Eye,
  FileText,
  ChevronRight,
  TrendingUp,
  Calendar,
} from 'lucide-react-native';
import { SkeletonCard } from '@/components/ui/SkeletonLoader';
import * as patientDb from '@/db/patientDb';

const { width } = Dimensions.get('window');

// ── Risk label helpers ────────────────────────────────────────
const RISK_LABEL: Record<string, string> = {
  low: 'LOW RISK',
  watch: 'WATCH',
  act_now: 'ACT NOW',
};

const RISK_SUMMARY: Record<string, string> = {
  low: 'Your pregnancy looks on track.',
  watch: 'Some indicators need attention.',
  act_now: 'Please contact your care team.',
};

// ── Sparkline (bar chart) ─────────────────────────────────────
const SparkLine = memo(({ data }: { data: number[] }) => {
  const points = data.length > 1 ? data : [0, 0, 0, 0, 0];
  const max = Math.max(...points, 2);
  const chartWidth = width - Spacing.xl * 2 - Spacing.base * 2;
  const chartHeight = 44;
  const barWidth = Math.floor((chartWidth - (points.length - 1) * 4) / points.length);

  const barColor = (value: number) => {
    if (value >= 2) return Colors.danger;
    if (value >= 1) return Colors.warning;
    return Colors.success;
  };

  return (
    <View style={styles.sparkWrap}>
      {Platform.OS === 'web' ? (
        <svg width={chartWidth} height={chartHeight} style={{ overflow: 'visible' }}>
          {points.map((p, i) => {
            const barH = Math.max(4, (p / max) * chartHeight);
            return (
              <rect
                key={i}
                x={i * (barWidth + 4)}
                y={chartHeight - barH}
                width={barWidth}
                height={barH}
                rx={3}
                fill={barColor(p)}
                opacity={0.8}
              />
            );
          })}
        </svg>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: chartHeight, gap: 4 }}>
          {points.map((p, i) => {
            const barH = Math.max(4, (p / max) * chartHeight);
            return (
              <View
                key={i}
                style={{ flex: 1, height: barH, backgroundColor: barColor(p), borderRadius: 3, opacity: 0.8 }}
              />
            );
          })}
        </View>
      )}
    </View>
  );
});

// ── Main Screen ───────────────────────────────────────────────
export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { unreadNotifications } = usePatientStore();

  const [riskData, setRiskData] = useState<any>(null);
  const [profileData, setProfileData] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [lastBPData, setLastBPData] = useState<any>(null);
  const [lastAnemiaData, setLastAnemiaData] = useState<any>(null);
  const [loadingRisk, setLoadingRisk] = useState(true);

  const mapLevel = useCallback((level: string) => {
    if (level === 'red') return 'act_now';
    if (level === 'yellow' || level === 'orange') return 'watch';
    return 'low';
  }, []);

  useEffect(() => {
    const loadData = async () => {
      if (!user?.id) return;
      try {
        // First pull the latest data from the backend
        await patientService.pullSync().catch(console.error);

        const [risk, profile, hist, bpHistory, anemiaHistory] = await Promise.all([
          getLatestRisk(),
          getProfile(),
          getRiskHistory(),
          patientDb.getBPHistory(user.id, 1),
          patientDb.getAnemiaHistory(user.id, 1),
        ]);
        setRiskData(risk);
        setProfileData(profile);
        setHistory(Array.isArray(hist) ? hist : []);
        setLastBPData(bpHistory[0] || null);
        setLastAnemiaData(anemiaHistory[0] || null);
      } catch {
        setRiskData(null);
      } finally {
        setLoadingRisk(false);
      }
    };
    loadData();
  }, [user]);

  const goTo = useCallback((route: string) => router.push(route as any), [router]);

  const riskTrendData = useMemo(() => {
    if (history.length === 0) return [0, 0, 0, 0, 0, 0, 0];
    return history
      .slice(0, 14)
      .reverse()
      .map(h => (h.level === 'red' ? 2 : h.level === 'yellow' || h.level === 'orange' ? 1 : 0));
  }, [history]);

  const lastBP = useMemo(() => {
    if (!lastBPData) return { value: '—', time: 'Not yet scanned', level: 'low' as const };
    const date = new Date(lastBPData.timestamp);
    const dateStr = isNaN(date.getTime()) ? 'Unknown date' : date.toLocaleDateString();
    return {
      value: `${lastBPData.systolic}/${lastBPData.diastolic}`,
      time: dateStr,
      level: mapLevel(lastBPData.riskFlag) as RiskLevel,
    };
  }, [lastBPData, mapLevel]);

  const lastAnemia = useMemo(() => {
    if (!lastAnemiaData) return { value: '—', time: 'Not yet scanned', level: 'low' as const };
    const date = new Date(lastAnemiaData.timestamp);
    const dateStr = isNaN(date.getTime()) ? 'Unknown date' : date.toLocaleDateString();
    const formattedVal = lastAnemiaData.level
      ? lastAnemiaData.level.charAt(0).toUpperCase() + lastAnemiaData.level.slice(1).replace('_', ' ')
      : '—';
    return {
      value: formattedVal,
      time: dateStr,
      level: mapLevel(lastAnemiaData.riskFlag) as RiskLevel,
    };
  }, [lastAnemiaData, mapLevel]);

  const firstName = useMemo(
    () => profileData?.full_name?.split(' ')[0] ?? user?.fullName?.split(' ')[0] ?? 'there',
    [profileData, user]
  );

  const weeksPregnant = useMemo(
    () => profileData?.gestational_week ?? (user as any)?.weeksPregnant ?? 20,
    [profileData, user]
  );

  const mappedRiskLevel: RiskLevel = useMemo(
    () => (riskData?.level ? (mapLevel(riskData.level) as RiskLevel) : 'low'),
    [riskData, mapLevel]
  );

  const riskColors = useMemo(() => getRiskColors(mappedRiskLevel), [mappedRiskLevel]);

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const bpColors = useMemo(() => getRiskColors(lastBP.level), [lastBP.level]);
  const anemiaColors = useMemo(() => getRiskColors(lastAnemia.level), [lastAnemia.level]);

  return (
    <View style={styles.container}>

      {/* ── Top Bar ── */}
      <Animated.View entering={FadeInUp.springify()} style={styles.topBar}>
        <View>
          <Text style={styles.greeting}>{greeting}</Text>
          <Text style={styles.name}>{firstName}</Text>
        </View>
        <View style={styles.topBarRight}>
          <TouchableOpacity onPress={() => goTo(Routes.notifications)} style={styles.iconBtn} activeOpacity={0.7}>
            <Bell size={20} color={Colors.textPrimary} />
            {unreadNotifications > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unreadNotifications}</Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => goTo(Routes.profile)} style={styles.avatarBtn} activeOpacity={0.7}>
            <Text style={styles.avatarText}>{firstName.charAt(0).toUpperCase()}</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* ── 1. Risk Hero Card ── */}
        <Animated.View entering={FadeInDown.delay(100).springify()}>
          {loadingRisk ? (
            <SkeletonCard />
          ) : (
            <TouchableOpacity
              onPress={() => goTo(Routes.riskDetail)}
              activeOpacity={0.92}
              style={[styles.heroCard, { backgroundColor: riskColors.bg, borderColor: riskColors.border }]}
            >
              <View style={styles.heroTop}>
                <View style={[styles.riskBadge, { backgroundColor: riskColors.text + '18' }]}>
                  <View style={[styles.riskDot, { backgroundColor: riskColors.text }]} />
                  <Text style={[styles.riskBadgeText, { color: riskColors.text }]}>
                    {RISK_LABEL[mappedRiskLevel]}
                  </Text>
                </View>
                <View style={styles.weekPill}>
                  <Text style={styles.weekPillText}>Week {weeksPregnant}</Text>
                </View>
              </View>

              <Text style={[styles.heroSummary, { color: riskColors.text }]}>
                {riskData?.explanation ?? RISK_SUMMARY[mappedRiskLevel]}
              </Text>

              <View style={styles.heroFooter}>
                <Text style={[styles.heroUpdated, { color: riskColors.text + 'AA' }]}>
                  {riskData?.created_at
                    ? (() => {
                        const date = new Date(riskData.created_at);
                        return isNaN(date.getTime()) ? 'No evaluations yet' : `Updated ${date.toLocaleString()}`;
                      })()
                    : 'No evaluations yet'}
                </Text>
                <View style={[styles.heroLink, { borderColor: riskColors.text + '30' }]}>
                  <Text style={[styles.heroLinkText, { color: riskColors.text }]}>View details</Text>
                  <ChevronRight size={14} color={riskColors.text} />
                </View>
              </View>
            </TouchableOpacity>
          )}
        </Animated.View>

        {/* ── 2. Daily Check-in CTA ── */}
        <Animated.View entering={FadeInDown.delay(200).springify()}>
          <TouchableOpacity
            onPress={() => goTo(Routes.checkIn)}
            activeOpacity={0.88}
            style={styles.checkinCard}
          >
            <View style={styles.checkinLeft}>
              <View style={styles.checkinIconWrap}>
                <Mic size={22} color={Colors.primary} />
              </View>
              <View>
                <Text style={styles.checkinTitle}>Daily Check-in</Text>
                <Text style={styles.checkinSub}>Amara is ready to hear from you</Text>
              </View>
            </View>
            <View style={styles.checkinBtn}>
              <Text style={styles.checkinBtnText}>Start</Text>
            </View>
          </TouchableOpacity>
        </Animated.View>

        {/* ── 3. Last Vitals ── */}
        <Animated.View entering={FadeInDown.delay(300).springify()}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Last Vitals</Text>
          </View>
          <View style={styles.vitalsRow}>
            {/* BP */}
            <TouchableOpacity
              onPress={() => goTo(Routes.bpScan)}
              activeOpacity={0.85}
              style={styles.vitalCard}
            >
              <View style={[styles.vitalIconWrap, { backgroundColor: bpColors.text + '15' }]}>
                <Activity size={18} color={bpColors.text} />
              </View>
              <Text style={styles.vitalLabel}>BLOOD PRESSURE</Text>
              <Text style={[styles.vitalValue, { color: bpColors.text }]}>{lastBP.value}</Text>
              <Text style={styles.vitalTime}>{lastBP.time}</Text>
            </TouchableOpacity>

            {/* Anemia */}
            <TouchableOpacity
              onPress={() => goTo(Routes.anemiaScan)}
              activeOpacity={0.85}
              style={styles.vitalCard}
            >
              <View style={[styles.vitalIconWrap, { backgroundColor: anemiaColors.text + '15' }]}>
                <Eye size={18} color={anemiaColors.text} />
              </View>
              <Text style={styles.vitalLabel}>ANEMIA</Text>
              <Text style={[styles.vitalValue, { color: anemiaColors.text }]}>{lastAnemia.value}</Text>
              <Text style={styles.vitalTime}>{lastAnemia.time}</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>

        {/* ── 4. Risk Trend ── */}
        <Animated.View entering={FadeInDown.delay(400).springify()}>
          <TouchableOpacity onPress={() => goTo(Routes.timeline)} activeOpacity={0.88} style={styles.surfaceCard}>
            <View style={styles.trendHeader}>
              <View style={styles.trendTitleRow}>
                <TrendingUp size={16} color={Colors.primary} />
                <Text style={styles.trendTitle}>Risk Trend</Text>
              </View>
              <Text style={styles.trendLink}>Last 2 weeks →</Text>
            </View>
            <SparkLine data={riskTrendData} />
            <View style={styles.trendLegend}>
              {[
                { color: Colors.success, label: 'Low' },
                { color: Colors.warning, label: 'Watch' },
                { color: Colors.danger, label: 'Act Now' },
              ].map(({ color, label }) => (
                <View key={label} style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: color }]} />
                  <Text style={styles.legendText}>{label}</Text>
                </View>
              ))}
            </View>
          </TouchableOpacity>
        </Animated.View>

        {/* ── 5. Upcoming + Records ── */}
        <Animated.View entering={FadeInDown.delay(500).springify()}>
          <View style={styles.surfaceCard}>
            <View style={styles.upcomingHeader}>
              <Calendar size={15} color={Colors.textMuted} />
              <Text style={styles.sectionTitle}>Upcoming</Text>
            </View>
            <View style={styles.upcomingRow}>
              <View style={styles.upcomingIconWrap}>
                <Mic size={14} color={Colors.primary} />
              </View>
              <View style={styles.upcomingText}>
                <Text style={styles.upcomingLabel}>Daily Check-in</Text>
                <Text style={styles.upcomingTime}>Daily · Recommended 6:00 PM</Text>
              </View>
            </View>
            <View style={styles.divider} />
            <View style={styles.upcomingRow}>
              <View style={styles.upcomingIconWrap}>
                <Activity size={14} color={Colors.textSecondary} />
              </View>
              <View style={styles.upcomingText}>
                <Text style={styles.upcomingLabel}>ANC Visit</Text>
                <Text style={styles.upcomingTime}>Check with your care team</Text>
              </View>
            </View>
            <View style={styles.divider} />
            <TouchableOpacity onPress={() => goTo(Routes.healthCard)} activeOpacity={0.7} style={styles.upcomingRow}>
              <View style={styles.upcomingIconWrap}>
                <FileText size={14} color={Colors.textSecondary} />
              </View>
              <View style={styles.upcomingText}>
                <Text style={styles.upcomingLabel}>Health Records</Text>
                <Text style={styles.upcomingTime}>View your full history</Text>
              </View>
              <ChevronRight size={14} color={Colors.textMuted} style={{ marginLeft: 'auto' }} />
            </TouchableOpacity>
          </View>
        </Animated.View>

      </ScrollView>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  // Top bar
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.base,
    paddingTop: Platform.OS === 'web' ? Spacing.lg : 52,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    zIndex: 10,
  },
  greeting: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    marginBottom: 1,
  },
  name: {
    fontFamily: FontFamily.display,
    fontSize: FontSize.xl,
    color: Colors.textPrimary,
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  badge: {
    position: 'absolute',
    top: -3,
    right: -3,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.surface,
  },
  badgeText: {
    fontFamily: FontFamily.bold,
    fontSize: 8,
    color: Colors.surface,
  },
  avatarBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.base,
    color: Colors.surface,
  },

  // Scroll
  scroll: { flex: 1 },
  scrollContent: {
    padding: Spacing.base,
    gap: Spacing.md,
    paddingBottom: Spacing.xxxl,
  },

  // Hero risk card
  heroCard: {
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1.5,
    gap: Spacing.md,
    ...Shadow.md,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  riskBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 5,
    borderRadius: Radius.pill,
  },
  riskDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  riskBadgeText: {
    fontFamily: FontFamily.bold,
    fontSize: 11,
    letterSpacing: 0.8,
  },
  weekPill: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface + '60',
  },
  weekPillText: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
  },
  heroSummary: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.md,
    lineHeight: 24,
  },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  heroUpdated: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.xs,
  },
  heroLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderWidth: 1,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  heroLinkText: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.xs,
  },

  // Check-in card
  checkinCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadow.sm,
  },
  checkinLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  checkinIconWrap: {
    width: 44,
    height: 44,
    borderRadius: Radius.lg,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkinTitle: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.base,
    color: Colors.textPrimary,
  },
  checkinSub: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    marginTop: 2,
  },
  checkinBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
  },
  checkinBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.sm,
    color: Colors.surface,
  },

  // Section header
  sectionHeader: {
    marginBottom: Spacing.sm,
  },
  sectionTitle: {
    fontFamily: FontFamily.bold,
    fontSize: 11,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: Spacing.sm,
  },

  // Shared surface style — all non-hero cards use this
  surfaceCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.md,
    ...Shadow.sm,
  },

  // Vitals
  vitalsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  vitalCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 4,
    ...Shadow.sm,
  },
  vitalIconWrap: {
    width: 34,
    height: 34,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  vitalLabel: {
    fontFamily: FontFamily.bold,
    fontSize: 9,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  vitalValue: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.lg,
  },
  vitalTime: {
    fontFamily: FontFamily.regular,
    fontSize: 10,
    color: Colors.textMuted,
  },

  // Trend card
  trendHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  trendTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  trendTitle: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.base,
    color: Colors.textPrimary,
  },
  trendLink: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.xs,
    color: Colors.primary,
  },
  sparkWrap: {
    paddingVertical: Spacing.xs,
  },
  trendLegend: {
    flexDirection: 'row',
    gap: Spacing.lg,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  legendText: {
    fontFamily: FontFamily.medium,
    fontSize: 11,
    color: Colors.textMuted,
  },

  // Upcoming
  upcomingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginBottom: 2,
  },
  upcomingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  upcomingIconWrap: {
    width: 30,
    height: 30,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  upcomingText: {
    gap: 2,
  },
  upcomingLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
  },
  upcomingTime: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.xs,
    color: Colors.textMuted,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 2,
  },
});
