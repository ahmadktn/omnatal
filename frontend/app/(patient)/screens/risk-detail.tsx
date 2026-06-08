// app/(patient)/screens/risk-detail.tsx

import React, { useState, useEffect, memo, useCallback, useMemo } from 'react';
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
import { getLatestRisk, getRiskHistory } from '@/services/riskService';
import {
  Heart,
  Eye,
  TrendingUp,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Phone,
  Share2,
  ClipboardList,
  ChevronLeft
} from 'lucide-react-native';
import { formatDate, formatDateTime } from '@/utils/date';

const ADVICE = {
  low: {
    color: Colors.success,
    bg: Colors.riskLow,
    text: 'You are doing great! Continue your daily check-ins and stay hydrated.',
  },
  watch: {
    color: Colors.warning,
    bg: Colors.riskWatch,
    text: 'Monitor your blood pressure daily. Rest more, reduce salt intake, and elevate your feet when sitting. Contact your health worker if symptoms worsen.',
  },
  act_now: {
    color: Colors.danger,
    bg: Colors.riskActNow,
    text: 'Your symptoms require immediate attention. Please call your health worker or go to the nearest clinic now.',
  },
};

const MonitorBadge = memo(({ label, status }: { label: string, status: string }) => {
  const colors = getRiskColors(status === 'low' ? 'low' : status === 'yellow' ? 'watch' : 'act_now');
  
  const Icon = useMemo(() => {
    if (label.toLowerCase().includes('hypertension')) return Heart;
    if (label.toLowerCase().includes('anemia')) return Eye;
    return TrendingUp;
  }, [label]);

  return (
    <View style={[styles.monitorBadge, { backgroundColor: colors.bg, borderColor: colors.border }]}>
      <Icon size={16} color={colors.text} style={{ marginRight: 4 }} />
      <View>
        <Text style={styles.monitorLabelMini}>{label}</Text>
        <Text style={[styles.monitorStatusMini, { color: colors.text }]}>
          {status === 'low' ? 'Stable' : status === 'yellow' ? 'Elevated' : 'Critical'}
        </Text>
      </View>
    </View>
  );
});

export default function RiskDetailScreen() {
  const router = useRouter();
  
  const [riskData, setRiskData] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const mapLevel = useCallback((level: string) => {
    if (level === 'red') return 'act_now';
    if (level === 'yellow' || level === 'orange') 
      return 'watch';
    return 'low';
  }, []);

  const handleShare = useCallback(() => {}, []);

  useEffect(() => {
    const load = async () => {
      try {
        const [latest, hist] = await Promise.all([
          getLatestRisk(),
          getRiskHistory(),
        ]);
        setRiskData(latest);
        setHistory(
          Array.isArray(hist) 
            ? hist.slice(0, 5) 
            : []
        );
      } catch {
        setRiskData({
          level: 'green',
          explanation: 'No risk data available yet.',
          action_card: {},
          trigger_sources: [],
          risk_score: 0,
        });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  // Early return after all hooks
  if (loading) return (
    <View style={{ flex: 1, 
      justifyContent: 'center', 
      alignItems: 'center',
      backgroundColor: Colors.background }}>
      <ActivityIndicator 
        color={Colors.primary} 
        size="large" />
      <Text style={{ 
        marginTop: 12,
        fontFamily: FontFamily.regular,
        fontSize: FontSize.base,
        color: Colors.textMuted }}>
        Loading risk data...
      </Text>
    </View>
  );

  if (!loading && !riskData) return (
    <View style={{ flex: 1,
      backgroundColor: Colors.background }}>
      <View style={[styles.header, 
        { backgroundColor: Colors.primaryLight }]}>
        <TouchableOpacity
          onPress={() => router.canGoBack() 
            ? router.back() 
            : router.replace(Routes.home as any)}
          style={styles.backBtn}>
          <ChevronLeft size={24} color={Colors.primary} strokeWidth={2.5} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle,
          { color: Colors.primary }]}>
          Risk Detail
        </Text>
        <View style={{ width: 40 }} />
      </View>
      <View style={{ flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 32, gap: 16 }}>
        <View style={{
          width: 80,
          height: 80,
          borderRadius: 40,
          backgroundColor: Colors.primaryLight,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: Spacing.sm
        }}>
          <ClipboardList size={38} color={Colors.primary} />
        </View>
        <Text style={{
          fontFamily: FontFamily.bold,
          fontSize: FontSize.xl,
          color: Colors.textPrimary,
          textAlign: 'center' }}>
          No risk data yet
        </Text>
        <Text style={{
          fontFamily: FontFamily.regular,
          fontSize: FontSize.base,
          color: Colors.textMuted,
          textAlign: 'center',
          lineHeight: 24 }}>
          Complete your first daily check-in
          with Amara to see your risk status
        </Text>
        <TouchableOpacity
          onPress={() => router.replace(
            Routes.checkIn as any
          )}
          style={{
            backgroundColor: Colors.primary,
            borderRadius: 100,
            paddingHorizontal: 24,
            paddingVertical: 14,
            marginTop: 8 }}>
          <Text style={{
            fontFamily: FontFamily.semiBold,
            fontSize: FontSize.base,
            color: Colors.surface }}>
            Start Check-in →
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  // Derived values for rendering
  const mappedLevel = mapLevel(riskData?.level ?? 'green');
  const riskColors = getRiskColors(mappedLevel);
  const advice = ADVICE[mappedLevel];
  const adviceText = typeof riskData?.action_card === 'object'
    ? Object.values(riskData?.action_card ?? {}).join(' ')
    : riskData?.action_card ?? advice.text;

  const timestamp = riskData?.created_at 
    ? formatDateTime(riskData.created_at) 
    : 'Just now';

  const mappedFactors = Array.isArray(riskData?.trigger_sources) 
    ? riskData.trigger_sources.map((s: string) => ({ 
          label: s, 
          detail: '' 
        }))
    : [];

  const mappedHistory = history.map((h: any, i: number) => {
    return {
      level: mapLevel(h.level ?? 'green'),
      label: h.level?.charAt(0).toUpperCase() + h.level?.slice(1) || 'Low Risk',
      date: formatDate(h.created_at),
    };
  });

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: riskColors.bg }]}>
        <TouchableOpacity
          onPress={() => router.canGoBack() ? router.back() : router.replace(Routes.home as any)}
          style={styles.backBtn}
        >
          <ChevronLeft size={24} color={riskColors.text} strokeWidth={2.5} />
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
          <RiskPill level={mappedLevel} size="lg" />
          <Text style={styles.timestamp}>{timestamp}</Text>
          
          <View style={styles.monitorsGrid}>
            <MonitorBadge label="Hypertension" status={riskData?.monitors?.gh || 'low'} />
            <MonitorBadge label="Anemia" status={riskData?.monitors?.anemia || 'low'} />
            <MonitorBadge label="PPH Risk" status={riskData?.monitors?.pph || 'low'} />
          </View>
        </View>

        {/* Summary */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>What this means</Text>
          <Text style={styles.summaryText}>{riskData?.explanation ?? 'No summary available'}</Text>
        </Card>

        {/* Factors */}
        {mappedFactors.length > 0 && (
          <Card style={styles.section}>
            <Text style={styles.sectionTitle}>Why you got this score</Text>
            <View style={styles.factors}>
              {mappedFactors.map((f: any, i: number) => (
                <View key={i} style={styles.factorRow}>
                  <View style={styles.factorIconWrap}>
                    <ClipboardList size={20} color={Colors.primary} />
                  </View>
                  <View style={styles.factorText}>
                    <Text style={styles.factorLabel}>{f.label}</Text>
                    <Text style={styles.factorDetail}>{f.detail}</Text>
                  </View>
                </View>
              ))}
            </View>
          </Card>
        )}

        {/* Advice */}
        <Card style={{ ...styles.section, backgroundColor: advice.bg, alignItems: 'center', gap: Spacing.sm }} variant="flat">
          <View style={{ marginBottom: Spacing.xs }}>
            {mappedLevel === 'low' ? (
              <CheckCircle2 size={36} color={Colors.success} />
            ) : mappedLevel === 'watch' ? (
              <AlertTriangle size={36} color={Colors.warning} />
            ) : (
              <AlertCircle size={36} color={Colors.danger} />
            )}
          </View>
          <Text style={[styles.adviceText, { color: advice.color, textAlign: 'center' }]}>
            {adviceText}
          </Text>
          {mappedLevel === 'act_now' && (
            <Button
              label="Call Health Worker"
              onPress={() => {}}
              variant="danger"
              fullWidth
              style={{ marginTop: Spacing.md }}
              icon={<Phone size={18} color={Colors.surface} />}
            />
          )}
        </Card>

        {/* History */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Risk History</Text>
          <View style={styles.history}>
            {mappedHistory.map((h, i) => {
              const hColors = getRiskColors(h.level);
              return (
                <View key={i} style={styles.historyRow}>
                  <View style={[styles.historyDot, { backgroundColor: hColors.color }]} />
                  <Text style={styles.historyDate}>{h.date}</Text>
                  <RiskPill level={h.level} size="sm" />
                </View>
              );
            })}
            {mappedHistory.length === 0 && (
              <Text style={{ color: Colors.textMuted }}>No history recorded.</Text>
            )}
          </View>
        </Card>

        {/* Share */}
        <Button
          label="Share with my health worker"
          onPress={handleShare}
          variant="outline"
          fullWidth
          style={{ marginBottom: Spacing.xxxl }}
          icon={<Share2 size={18} color={Colors.primary} />}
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
  factorIconWrap: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  factorText: { flex: 1 },
  factorLabel: { fontFamily: FontFamily.medium, fontSize: FontSize.base, color: Colors.textPrimary },
  factorDetail: { fontFamily: FontFamily.regular, fontSize: FontSize.sm, color: Colors.textMuted },
  adviceText: { fontFamily: FontFamily.medium, fontSize: FontSize.base, lineHeight: 24 },
  history: { gap: Spacing.md },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  historyDot: { width: 10, height: 10, borderRadius: 5 },
  historyDate: { fontFamily: FontFamily.regular, fontSize: FontSize.sm, color: Colors.textMuted, flex: 1 },
  monitorsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    justifyContent: 'center',
    marginTop: Spacing.lg,
  },
  monitorBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    borderWidth: 1,
    minWidth: 100,
  },
  monitorIconMini: { fontSize: 16 },
  monitorLabelMini: { fontFamily: FontFamily.bold, fontSize: 10, color: Colors.textSecondary, textTransform: 'uppercase' },
  monitorStatusMini: { fontFamily: FontFamily.bold, fontSize: 11 },
});
