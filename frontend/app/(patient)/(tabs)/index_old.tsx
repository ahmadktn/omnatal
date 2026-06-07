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
import { Card } from '@/components/ui/Card';
import { RiskPill } from '@/components/ui/RiskPill';
import { Button } from '@/components/ui/Button';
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
import Animated, { FadeInDown, FadeInRight, FadeInUp } from 'react-native-reanimated';
import { 
  Bell, 
  Mic, 
  Activity, 
  Eye, 
  FileText, 
  ChevronRight,
  TrendingUp,
  Calendar,
  Hand,
} from 'lucide-react-native';
import { SkeletonCard } from '@/components/ui/SkeletonLoader';

const { width } = Dimensions.get('window');

// ── Quick Action Button ───────────────────────────────────────
const QuickAction = memo(({
  icon: Icon,
  label,
  onPress,
  accent,
  index,
}: {
  icon: any;
  label: string;
  onPress: () => void;
  accent?: string;
  index: number;
}) => {
  const bgAccent = accent || Colors.primary;
  const bgLight = bgAccent + '15';
  const borderColor = bgAccent + '40';

  return (
    <Animated.View entering={FadeInDown.delay(600 + index * 100).springify()}>
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.75}
        style={styles.quickAction}
      >
        <View style={[
          styles.quickActionIcon,
          {
            backgroundColor: bgLight,
            borderColor,
          },
        ]}>
          <Icon size={28} color={bgAccent} />
        </View>
        <Text style={styles.quickActionLabel}>{label}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
});

// ── Health Monitor Item ───────────────────────────────────────
const HealthMonitor = memo(({
  label,
  status,
  icon: Icon,
  index,
}: {
  label: string;
  status: 'low' | 'yellow' | 'red';
  icon: any;
  index: number;
}) => {
  const colors = getRiskColors(status === 'low' ? 'low' : status === 'yellow' ? 'watch' : 'act_now');
  
  return (
    <Animated.View 
      entering={FadeInRight.delay(700 + index * 100).springify()}
      style={[styles.monitorItem, { backgroundColor: colors.bg, borderColor: colors.border }]}
    >
      <View style={[styles.monitorIcon, { backgroundColor: colors.text + '20' }]}>
        <Icon size={20} color={colors.text} />
      </View>
      <View style={styles.monitorText}>
        <Text style={styles.monitorLabel}>{label}</Text>
        <Text style={[styles.monitorStatus, { color: colors.text }]}>
          {status === 'low' ? 'Stable' : status === 'yellow' ? 'Elevated' : 'Critical'}
        </Text>
      </View>
    </Animated.View>
  );
});

// ── Mini Sparkline Chart ──────────────────────────────────────
const SparkLine = memo(({ data }: { data: number[] }) => {
  const points = data.length > 1 ? data : [0, 0, 0, 0, 0];
  const max = Math.max(...points, 2);
  const min = 0;
  const chartWidth = width - Spacing.xl * 2 - Spacing.base * 2;
  const chartHeight = 50;

  // Bar chart — works on both native and web
  const barColor = (value: number) => {
    if (value >= 2) return Colors.danger;
    if (value >= 1) return Colors.warning;
    return Colors.success;
  };

  const barWidth = Math.floor((chartWidth - (points.length - 1) * 4) / points.length);

  return (
    <View style={styles.sparkContainer}>
      {Platform.OS === 'web' ? (
        <svg
          width={chartWidth}
          height={chartHeight + 8}
          style={{ overflow: 'visible' }}
        >
          {/* Risk band lines */}
          {points.map((p, i) => {
            const barH = Math.max(4, ((p - min) / (max - min)) * chartHeight);
            const x = i * (barWidth + 4);
            return (
              <rect
                key={i}
                x={x}
                y={chartHeight - barH}
                width={barWidth}
                height={barH}
                rx={3}
                fill={barColor(p)}
                opacity={0.85}
              />
            );
          })}
        </svg>
      ) : (
        /* Native: View-based bar chart */
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: chartHeight + 8, gap: 4 }}>
          {points.map((p, i) => {
            const barH = Math.max(4, ((p - min) / (max - min)) * chartHeight);
            return (
              <View
                key={i}
                style={{
                  flex: 1,
                  height: barH,
                  backgroundColor: barColor(p),
                  borderRadius: 3,
                  opacity: 0.85,
                }}
              />
            );
          })}
        </View>
      )}
    </View>
  );
});

// ── Scan Summary Card ─────────────────────────────────────────
const ScanCard = memo(({
  icon: Icon,
  title,
  value,
  sub,
  riskLevel,
  onPress,
  index,
}: {
  icon: any;
  title: string;
  value: string;
  sub: string;
  riskLevel: RiskLevel;
  onPress: () => void;
  index: number;
}) => {
  const colors = getRiskColors(riskLevel);

  return (
    <Animated.View entering={FadeInRight.delay(800 + index * 100).springify()}>
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.8}
        style={[styles.scanCard, { backgroundColor: colors.bg, borderColor: colors.border, borderWidth: 1 }]}
      >
        <View style={styles.scanCardInner}>
          <View style={[styles.scanIconWrapper, { backgroundColor: colors.text + '20' }]}>
            <Icon size={24} color={colors.text} />
          </View>
          <View style={styles.scanTextContainer}>
            <Text style={styles.scanTitle}>{title}</Text>
            <Text style={[styles.scanValue, { color: colors.text }]}>{value}</Text>
            <Text style={styles.scanSub}>{sub}</Text>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
});

import * as patientDb from '@/db/patientDb';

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

  const mapLevel = useCallback(
    (level: string) => {
      if (level === 'red') return 'act_now';
      if (level === 'yellow' || 
          level === 'orange') return 'watch';
      return 'low';
    }, []
  );

  useEffect(() => {
    const loadData = async () => {
      if (!user?.id) return;
      try {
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
      } catch (error) {
        setRiskData(null);
      } finally {
        setLoadingRisk(false);
      }
    };
    loadData();
  }, [user]);

  const riskTrendData = useMemo(() => {
    if (history.length === 0) return [0, 0, 0, 0, 0];
    return history
      .slice(0, 10)
      .reverse()
      .map(h => h.level === 'red' ? 2 : h.level === 'yellow' || h.level === 'orange' ? 1 : 0);
  }, [history]);

  const lastBP = useMemo(() => {
    if (!lastBPData) return { value: 'No data', time: 'Not yet scanned', level: 'low' };
    return {
      value: `${lastBPData.systolic}/${lastBPData.diastolic}`, 
      time: new Date(lastBPData.timestamp).toLocaleDateString(),
      level: mapLevel(lastBPData.riskFlag)
    };
  }, [lastBPData, mapLevel]);

  const lastAnemia = useMemo(() => {
    if (!lastAnemiaData) return { value: 'No data', time: 'Not yet scanned', level: 'low' };
    return {
      value: lastAnemiaData.level.charAt(0).toUpperCase() + lastAnemiaData.level.slice(1).replace('_', ' '), 
      time: new Date(lastAnemiaData.timestamp).toLocaleDateString(),
      level: mapLevel(lastAnemiaData.riskFlag)
    };
  }, [lastAnemiaData, mapLevel]);

  const firstName = useMemo(() =>
    profileData?.full_name?.split(' ')[0] 
    ?? user?.fullName?.split(' ')[0] 
    ?? 'there',
    [profileData, user]
  );

  const weeksPregnant = useMemo(() =>
    profileData?.gestational_week 
    ?? (user as any)?.weeksPregnant 
    ?? 20,
    [profileData, user]
  );

  const riskColors = useMemo(() =>
    getRiskColors(
      riskData?.level 
        ? mapLevel(riskData.level) 
        : 'low'
    ),
    [riskData, mapLevel]
  );

  const goTo = useCallback((route: string) => {
    router.push(route as any);
  }, [router]);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  return (
    <View style={styles.container}>
      {/* ── Top Bar ── */}
      <Animated.View entering={FadeInUp.springify()} style={styles.topBar}>
        <View style={styles.topBarLeft}>
          <Text style={styles.greeting}>{greeting},</Text>
          <View style={styles.nameRow}>
            <Text style={styles.name}>{firstName}</Text>
            <Hand size={22} color={Colors.primary} style={{ marginLeft: 6, marginTop: 2 }} />
          </View>
          <View style={styles.weekBadge}>
            <Text style={styles.weekBadgeText}>Week {weeksPregnant}</Text>
          </View>
        </View>
        <View style={styles.topBarRight}>
          <TouchableOpacity
            onPress={() => goTo(Routes.notifications)}
            style={styles.iconBtn}
            activeOpacity={0.7}
          >
            <Bell size={22} color={Colors.primary} />
            {unreadNotifications > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unreadNotifications}</Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => goTo(Routes.profile)}
            style={styles.avatarBtn}
            activeOpacity={0.7}
          >
            <Text style={styles.avatarText}>
              {firstName.charAt(0).toUpperCase()}
            </Text>
          </TouchableOpacity>
        </View>
      </Animated.View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {loadingRisk ? (
          <SkeletonCard />
        ) : (
          <TouchableOpacity
            onPress={() => goTo(Routes.riskDetail)}
            activeOpacity={0.9}
            style={[styles.riskCard, 
              { backgroundColor: riskColors.bg, borderColor: riskColors.border }]}
          >
            <View style={styles.riskCardTop}>
              <RiskPill 
                level={riskData?.level 
                  ? mapLevel(riskData.level) 
                  : 'low'} 
                size="lg" />
              <ChevronRight size={24} color={riskColors.text} opacity={0.6} />
            </View>
            <Text style={[styles.riskSummary,
              { color: riskColors.text }]}>
              {riskData?.explanation 
                ?? 'Complete your first check-in to see your risk status'}
            </Text>
            <Text style={[styles.riskUpdated, { color: riskColors.text }]}>
              {riskData?.created_at
                ? `Last updated: ${new Date(
                    riskData.created_at
                  ).toLocaleString()}`
                : 'No evaluations yet'}
            </Text>
          </TouchableOpacity>
        )}

        {/* ── Health Monitors ── */}
        <View>
          <Text style={styles.sectionTitle}>Maternal Health Monitors</Text>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.monitorsRow}
          >
            <HealthMonitor
              label="Hypertension"
              status={riskData?.monitors?.gh || 'low'}
              icon={Activity}
              index={0}
            />
            <HealthMonitor
              label="Anemia"
              status={riskData?.monitors?.anemia || 'low'}
              icon={Eye}
              index={1}
            />
            <HealthMonitor
              label="PPH Risk"
              status={riskData?.monitors?.pph || 'low'}
              icon={TrendingUp}
              index={2}
            />
          </ScrollView>
        </View>

        {/* ── Check-in Nudge ── */}
        <Card style={styles.nudgeCard} variant="elevated" delay={200}>
          <View style={styles.nudgeContent}>
            <View style={styles.nudgeIconWrapper}>
              <Mic size={32} color={Colors.primary} />
            </View>
            <View style={styles.nudgeText}>
              <Text style={styles.nudgeTitle}>Daily Check-in</Text>
              <Text style={styles.nudgeSub}>Amara is ready to hear from you</Text>
            </View>
          </View>
          <Button
            label="Check in now"
            onPress={() => goTo(Routes.checkIn)}
            size="sm"
            style={styles.nudgeBtn}
          />
        </Card>

        {/* ── Quick Actions ── */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.quickActionsRow}>
          <QuickAction
            icon={Mic}
            label="Check-in"
            onPress={() => goTo(Routes.checkIn)}
            accent={Colors.primary}
            index={0}
          />
          <QuickAction
            icon={Activity}
            label="BP Scan"
            onPress={() => goTo(Routes.bpScan)}
            accent={Colors.danger}
            index={1}
          />
          <QuickAction
            icon={Eye}
            label="Anemia"
            onPress={() => goTo(Routes.anemiaScan)}
            accent={Colors.warning}
            index={2}
          />
          <QuickAction
            icon={FileText}
            label="Records"
            onPress={() => goTo(Routes.healthCard)}
            accent={Colors.secondary}
            index={3}
          />
        </View>

        {/* ── Risk Trend ── */}
        <TouchableOpacity
          onPress={() => goTo(Routes.timeline)}
          activeOpacity={0.9}
        >
          <Card style={styles.trendCard} delay={400}>
            <View style={styles.trendHeader}>
              <View style={styles.trendTitleRow}>
                <TrendingUp size={18} color={Colors.primary} style={{ marginRight: 8 }} />
                <Text style={styles.trendTitle}>Risk Trend</Text>
              </View>
              <Text style={styles.trendSub}>Last 2 weeks →</Text>
            </View>
            <SparkLine data={riskTrendData} />
            <View style={styles.trendLegend}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: Colors.success }]} />
                <Text style={styles.legendText}>Low</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: Colors.warning }]} />
                <Text style={styles.legendText}>Watch</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: Colors.danger }]} />
                <Text style={styles.legendText}>Act Now</Text>
              </View>
            </View>
          </Card>
        </TouchableOpacity>

        {/* ── Last Scan Summary ── */}
        <Text style={styles.sectionTitle}>Last Scans</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scanCardsRow}
        >
          <ScanCard
            icon={Activity}
            title="Blood Pressure"
            value={lastBP.value}
            sub={lastBP.time}
            riskLevel={lastBP.level as any ?? 'low'}
            onPress={() => goTo(Routes.bpScan)}
            index={0}
          />
          <ScanCard
            icon={Eye}
            title="Anemia"
            value={lastAnemia.value}
            sub={lastAnemia.time}
            riskLevel={lastAnemia.level as any ?? 'low'}
            onPress={() => goTo(Routes.anemiaScan)}
            index={1}
          />
        </ScrollView>

        {/* ── Upcoming Reminder ── */}
        <Card style={styles.reminderCard} variant="flat" delay={600}>
          <View style={styles.reminderHeader}>
            <Calendar size={18} color={Colors.textPrimary} style={{ marginRight: 8 }} />
            <Text style={styles.reminderTitle}>Upcoming</Text>
          </View>
          <View style={styles.reminderRow}>
            <View style={styles.reminderIconSmall}>
              <Mic size={16} color={Colors.primary} />
            </View>
            <View>
              <Text style={styles.reminderLabel}>Daily Check-in</Text>
              <Text style={styles.reminderTime}>Daily · Recommended 6:00 PM</Text>
            </View>
          </View>
          <View style={styles.reminderDivider} />
          <View style={styles.reminderRow}>
            <View style={styles.reminderIconSmall}>
              <Activity size={16} color={Colors.secondary} />
            </View>
            <View>
              <Text style={styles.reminderLabel}>ANC Visit</Text>
              <Text style={styles.reminderTime}>Check with your care team</Text>
            </View>
          </View>
        </Card>

      </ScrollView>
    </View>
  );
}

// ── Screen Styles ─────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.base,
    paddingTop: Platform.OS === 'web' ? Spacing.lg : 52,
    paddingBottom: Spacing.base,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    ...Shadow.sm,
    zIndex: 10,
  },
  topBarLeft: {
    gap: 2,
  },
  greeting: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  name: {
    fontFamily: FontFamily.display,
    fontSize: FontSize.xl,
    color: Colors.textPrimary,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  weekBadge: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.pill,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  weekBadgeText: {
    fontFamily: FontFamily.bold,
    fontSize: 10,
    color: Colors.surface,
    textTransform: 'uppercase',
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 18,
    height: 18,
    borderRadius: 9,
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
    width: 42,
    height: 42,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.sm,
  },
  avatarText: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.base,
    color: Colors.surface,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.base,
    gap: Spacing.lg,
    paddingBottom: Spacing.xxxl,
  },
  riskCard: {
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    gap: Spacing.base,
    ...Shadow.lg,
    borderWidth: 1.5,
  },
  riskCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  riskSummary: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.md,
    lineHeight: 26,
  },
  riskUpdated: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.xs,
    opacity: 0.7,
  },
  nudgeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  nudgeContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  nudgeIconWrapper: {
    width: 56,
    height: 56,
    borderRadius: Radius.lg,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nudgeText: {
    gap: 2,
  },
  nudgeTitle: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.base,
    color: Colors.textPrimary,
  },
  nudgeSub: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  nudgeBtn: {
    marginLeft: Spacing.sm,
  },
  sectionTitle: {
    fontFamily: FontFamily.bold,
    fontSize: 11,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginTop: Spacing.sm,
  },
  quickActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  quickAction: {
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
  },
  quickActionIcon: {
    width: 64,
    height: 64,
    borderRadius: Radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.sm,
    borderWidth: 1.5,
  },
  quickActionLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: 11,
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  trendCard: {
    gap: Spacing.lg,
  },
  trendHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  trendTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  trendTitle: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.base,
    color: Colors.textPrimary,
  },
  trendSub: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.xs,
    color: Colors.primary,
  },
  sparkContainer: {
    paddingVertical: Spacing.sm,
  },
  trendLegend: {
    flexDirection: 'row',
    gap: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontFamily: FontFamily.medium,
    fontSize: 11,
    color: Colors.textMuted,
  },
  scanCardsRow: {
    gap: Spacing.md,
    paddingRight: Spacing.base,
  },
  scanCard: {
    width: 200,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    ...Shadow.md,
  },
  scanCardInner: {
    gap: Spacing.md,
  },
  scanIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanTextContainer: {
    gap: 2,
  },
  scanTitle: {
    fontFamily: FontFamily.bold,
    fontSize: 10,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  scanValue: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.lg,
  },
  scanSub: {
    fontFamily: FontFamily.regular,
    fontSize: 11,
    color: Colors.textMuted,
  },
  reminderCard: {
    gap: Spacing.md,
  },
  reminderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  reminderTitle: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.base,
    color: Colors.textPrimary,
  },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  reminderIconSmall: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  reminderLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
  },
  reminderTime: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    marginTop: 2,
  },
  reminderDivider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 4,
  },
  monitorsRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    paddingRight: Spacing.base,
    marginTop: Spacing.xs,
  },
  monitorItem: {
    width: 140,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    ...Shadow.sm,
  },
  monitorIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monitorText: {
    gap: 1,
  },
  monitorLabel: {
    fontFamily: FontFamily.bold,
    fontSize: 10,
    color: Colors.textSecondary,
    textTransform: 'uppercase',
  },
  monitorStatus: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.sm,
  },
});
