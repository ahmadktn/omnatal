// app/(patient)/home.tsx

import React, { memo, useCallback, useMemo, useEffect, useState } from 'react';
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
import { Routes } from '@/constants/routes';
import { RiskLevel } from '@/types';
import Animated, { FadeInDown, FadeInRight, FadeInUp } from 'react-native-reanimated';
import { 
  Bell, 
  User, 
  Mic, 
  Activity, 
  Eye, 
  FileText, 
  ChevronRight,
  TrendingUp,
  Calendar,
} from 'lucide-react-native';
import { patientService } from '@/services/patientService';

const { width } = Dimensions.get('window');

// ── Mock Data ─────────────────────────────────────────────────
const MOCK_RISK = {
  level: 'watch' as RiskLevel,
  summary: 'Your BP readings have been slightly elevated. Please check in today.',
  lastUpdated: '2 hours ago',
};

const MOCK_BP = { systolic: 128, diastolic: 82, timestamp: 'Today 9:14 AM' };
const MOCK_ANEMIA = { level: 'Normal', timestamp: 'Yesterday' };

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

// ── Mini Sparkline Chart ──────────────────────────────────────
const SparkLine = memo(() => {
  const points = [30, 45, 35, 60, 50, 70, 55, 65, 48, 72, 60, 80, 65, 75];
  const max = Math.max(...points);
  const min = Math.min(...points);
  const chartWidth = width - Spacing.xl * 2 - Spacing.base * 2;
  const chartHeight = 50;

  const pathPoints = useMemo(() =>
    points.map((p, i) => {
      const x = (i / (points.length - 1)) * chartWidth;
      const y = chartHeight - ((p - min) / (max - min)) * chartHeight;
      return `${x},${y}`;
    }).join(' '),
    [chartWidth, chartHeight]
  );

  return (
    <View style={styles.sparkContainer}>
      {Platform.OS === 'web' ? (
        <svg
          width={chartWidth}
          height={chartHeight + 8}
          style={{ overflow: 'visible' }}
        >
          <polyline
            points={pathPoints}
            fill="none"
            stroke={Colors.warning}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle
            cx={chartWidth}
            cy={chartHeight - ((points[points.length-1] - min) / (max - min)) * chartHeight}
            r="4"
            fill={Colors.warning}
          />
        </svg>
      ) : (
        <View style={{ height: chartHeight + 8, width: chartWidth, backgroundColor: Colors.border, borderRadius: 4 }} />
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

// ── Main Screen ───────────────────────────────────────────────
export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { 
    riskStatus, 
    bpHistory, 
    anemiaHistory, 
    unreadNotifications 
  } = usePatientStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    const init = async () => {
      try {
        await patientService.loadLocalData(user.id);
      } catch (e) {
        console.error('Error loading home data:', e);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [user?.id]);

  const firstName = useMemo(() =>
    user?.fullName?.split(' ')[0] ?? 'Amina',
    [user?.fullName]
  );

  const weeksPregnant = useMemo(() =>
    (user as any)?.gestationalWeek ?? 20,
    [user]
  );

  const latestBP = useMemo(() => bpHistory[0], [bpHistory]);
  const latestAnemia = useMemo(() => anemiaHistory[0], [anemiaHistory]);

  const currentRiskLevel = (riskStatus?.level as RiskLevel) || 'green';
  const riskColors = useMemo(() =>
    getRiskColors(currentRiskLevel),
    [currentRiskLevel]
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

  if (loading && !bpHistory.length) {
    return (
      <View style={[styles.container, { justifyContent: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* ── Top Bar ── */}
      <Animated.View entering={FadeInUp.springify()} style={styles.topBar}>
        <View style={styles.topBarLeft}>
          <Text style={styles.greeting}>{greeting},</Text>
          <Text style={styles.name}>{firstName} 👋</Text>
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
        {/* ── Risk Status Hero Card ── */}
        <TouchableOpacity
          onPress={() => goTo(Routes.riskDetail)}
          activeOpacity={0.9}
        >
          <Card 
            variant="glass" 
            style={[
              styles.riskCard,
              {
                backgroundColor: riskColors.bg,
                borderColor: riskColors.border,
              },
            ]}
          >
            <View style={styles.riskCardTop}>
              <RiskPill level={currentRiskLevel} size="lg" />
              <ChevronRight size={24} color={riskColors.text} opacity={0.6} />
            </View>
            <Text style={[styles.riskSummary, { color: riskColors.text }]}>
              {riskStatus?.summary || 'Routine monitoring. Continue your daily check-ins.'}
            </Text>
            <Text style={[styles.riskUpdated, { color: riskColors.text }]}>
              Last updated: {riskStatus?.lastUpdated || 'Recently'}
            </Text>
          </Card>
        </TouchableOpacity>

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
            <SparkLine />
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
          {latestBP ? (
            <ScanCard
              icon={Activity}
              title="Blood Pressure"
              value={`${latestBP.systolic}/${latestBP.diastolic}`}
              sub={new Date(latestBP.timestamp).toLocaleString()}
              riskLevel={latestBP.riskFlag}
              onPress={() => goTo(Routes.scans)}
              index={0}
            />
          ) : (
            <ScanCard
              icon={Activity}
              title="Blood Pressure"
              value="No data"
              sub="Take your first scan"
              riskLevel="green"
              onPress={() => goTo(Routes.bpScan)}
              index={0}
            />
          )}
          
          {latestAnemia ? (
            <ScanCard
              icon={Eye}
              title="Anemia"
              value={latestAnemia.level.toUpperCase()}
              sub={new Date(latestAnemia.timestamp).toLocaleString()}
              riskLevel={latestAnemia.riskFlag}
              onPress={() => goTo(Routes.scans)}
              index={1}
            />
          ) : (
            <ScanCard
              icon={Eye}
              title="Anemia"
              value="No data"
              sub="Take your first scan"
              riskLevel="green"
              onPress={() => goTo(Routes.anemiaScan)}
              index={1}
            />
          )}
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
              <Text style={styles.reminderTime}>Today at 6:00 PM</Text>
            </View>
          </View>
          <View style={styles.reminderDivider} />
          <View style={styles.reminderRow}>
            <View style={styles.reminderIconSmall}>
              <Activity size={16} color={Colors.secondary} />
            </View>
            <View>
              <Text style={styles.reminderLabel}>ANC Visit</Text>
              <Text style={styles.reminderTime}>Friday, 13 Jun 2025</Text>
            </View>
          </View>
        </Card>

      </ScrollView>

      {/* ── Bottom Tab Bar ── */}
      <BottomTabBar active="home" />
    </View>
  );
}

import { BottomTabBar } from '@/components/ui/BottomTabBar';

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
});
