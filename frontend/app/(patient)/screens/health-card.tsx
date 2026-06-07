// app/(patient)/screens/health-card.tsx

import React, { memo, useState, useEffect } from 'react';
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
import { Button } from '@/components/ui/Button';
import {
  Colors,
  FontFamily,
  FontSize,
  Spacing,
  Radius,
  Shadow,
} from '@/constants/theme';
import { Routes } from '@/constants/routes';
import { useAuthStore } from '@/store/authStore';
import { getProfile } from '@/services/patientService';
import { getLatestRisk } from '@/services/riskService';
import * as patientDb from '@/db/patientDb';

const DataRow = memo(({ label, value }: { label: string; value: string }) => (
  <View style={styles.dataRow}>
    <Text style={styles.dataLabel}>{label}</Text>
    <Text style={styles.dataValue}>{value}</Text>
  </View>
));

export default function HealthCardScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  
  const [profile, setProfile] = useState<any>(null);
  const [riskData, setRiskData] = useState<any>(null);
  const [latestBP, setLatestBP] = useState<any>(null);
  const [latestAnemia, setLatestAnemia] = useState<any>(null);
  const [latestCheckIn, setLatestCheckIn] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const mapLevel = (level: string) => {
    if (level === 'red') return 'act_now';
    if (level === 'yellow' || level === 'orange') return 'watch';
    return 'low';
  };

  useEffect(() => {
    const load = async () => {
      if (!user?.id) return;
      try {
        const [p, r, bp, anemia, ci] = await Promise.all([
          getProfile(user.id),
          getLatestRisk(),
          patientDb.getBPHistory(user.id, 1),
          patientDb.getAnemiaHistory(user.id, 1),
          patientDb.getCheckIns(user.id, 1),
        ]);
        setProfile(p);
        setRiskData(r);
        setLatestBP(bp[0] || null);
        setLatestAnemia(anemia[0] || null);
        setLatestCheckIn(ci[0] || null);
      } catch {
        // Fall back to auth store data
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user]);

  if (loading) return (
    <View style={{ flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: Colors.background }}>
      <ActivityIndicator 
        color={Colors.primary} size="large" />
    </View>
  );

  if (!loading && !profile) return (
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
          Health Card
        </Text>
        <View style={{ width: 40 }} />
      </View>
      <View style={{ flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 32, gap: 16 }}>
        <Text style={{ fontSize: 64 }}>📄</Text>
        <Text style={{
          fontFamily: FontFamily.bold,
          fontSize: FontSize.xl,
          color: Colors.textPrimary,
          textAlign: 'center' }}>
          Health card unavailable
        </Text>
        <Text style={{
          fontFamily: FontFamily.regular,
          fontSize: FontSize.base,
          color: Colors.textMuted,
          textAlign: 'center',
          lineHeight: 24 }}>
          Complete your profile and first
          check-in to generate your health card
        </Text>
      </View>
    </View>
  );

  const fullName = profile?.full_name ?? user?.fullName ?? 'Patient';
  const weeksPregnant = profile?.gestational_week ?? (user as any)?.weeksPregnant ?? 0;
  const currentRiskLevel = mapLevel(riskData?.level ?? 'green');
  
  const riskUpdatedText = riskData?.created_at
    ? (() => {
        const date = new Date(riskData.created_at);
        return isNaN(date.getTime()) ? 'Not yet evaluated' : date.toLocaleString();
      })()
    : 'Not yet evaluated';

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.canGoBack() ? router.back() : router.replace(Routes.home as any)}
          style={styles.backBtn}
        >
          <Text style={[styles.backText, { color: Colors.primary }]}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Health Card</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Card Preview */}
        <View style={styles.card}>
          {/* Card Header */}
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.cardAppName}>Omnatal</Text>
              <Text style={styles.cardTagline}>Maternal Health Record</Text>
            </View>
            <Text style={styles.cardEmoji}>🌸</Text>
          </View>

          {/* Patient Info */}
          <View style={styles.cardSection}>
            <View style={styles.cardAvatar}>
              <Text style={styles.cardAvatarText}>
                {fullName.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardName}>{fullName}</Text>
              <Text style={styles.cardWeek}>Gestational Week {weeksPregnant}</Text>
            </View>
            <RiskPill level={currentRiskLevel} size="sm" />
          </View>

          <View style={styles.cardDivider} />

          {/* Risk Status */}
          <View style={styles.cardBlock}>
            <Text style={styles.blockTitle}>Current Risk Status</Text>
            <View style={styles.riskRow}>
              <RiskPill level={currentRiskLevel} />
              <Text style={styles.blockSub}>Updated {riskUpdatedText}</Text>
            </View>
          </View>

          <View style={styles.cardDivider} />

          {/* Last BP */}
          <View style={styles.cardBlock}>
            <Text style={styles.blockTitle}>Last BP Reading</Text>
            {latestBP ? (
              <>
                <DataRow label="Blood Pressure" value={`${latestBP.systolic} / ${latestBP.diastolic} mmHg`} />
                <DataRow label="Heart Rate" value={`${latestBP.heartRate} bpm`} />
                <DataRow label="Date" value={(() => {
                  const date = new Date(latestBP.timestamp);
                  return isNaN(date.getTime()) ? 'Unknown date' : date.toLocaleString();
                })()} />
              </>
            ) : (
              <Text style={styles.noData}>No records found</Text>
            )}
          </View>

          <View style={styles.cardDivider} />

          {/* Last Anemia */}
          <View style={styles.cardBlock}>
            <Text style={styles.blockTitle}>Last Anemia Scan</Text>
            {latestAnemia ? (
              <>
                <DataRow label="Result" value={latestAnemia.level.toUpperCase()} />
                <DataRow label="Date" value={(() => {
                  const date = new Date(latestAnemia.timestamp);
                  return isNaN(date.getTime()) ? 'Unknown date' : date.toLocaleString();
                })()} />
              </>
            ) : (
              <Text style={styles.noData}>No records found</Text>
            )}
          </View>

          <View style={styles.cardDivider} />

          {/* Check-in Summary */}
          <View style={styles.cardBlock}>
            <Text style={styles.blockTitle}>Latest Check-in</Text>
            {latestCheckIn ? (
              <>
                <DataRow label="Mode" value={latestCheckIn.type.toUpperCase()} />
                <DataRow label="Summary" value={latestCheckIn.summary || 'Completed'} />
                <DataRow label="Date" value={(() => {
                  const date = new Date(latestCheckIn.timestamp);
                  return isNaN(date.getTime()) ? 'Unknown date' : date.toLocaleString();
                })()} />
              </>
            ) : (
              <Text style={styles.noData}>No records found</Text>
            )}
          </View>

          {/* Card Footer */}
          <View style={styles.cardFooter}>
            <Text style={styles.cardFooterText}>
              Generated by Omnatal • {new Date().toLocaleDateString()}
            </Text>
          </View>
        </View>

        {/* CTAs */}
        <Button
          label="📄 Export PDF"
          onPress={() => {}}
          fullWidth
          size="lg"
          style={{ marginTop: Spacing.md }}
        />
        <Button
          label="📤 Share with Health Worker"
          onPress={() => {}}
          variant="outline"
          fullWidth
          style={{ marginTop: Spacing.sm, marginBottom: Spacing.xxxl }}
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
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  backText: { fontSize: 24 },
  headerTitle: { flex: 1, textAlign: 'center', fontFamily: FontFamily.semiBold, fontSize: FontSize.md, color: Colors.textPrimary },
  scroll: { flex: 1 },
  content: { padding: Spacing.base, paddingBottom: Spacing.xxxl },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.card,
    overflow: 'hidden',
    ...Shadow.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    padding: Spacing.base,
  },
  cardAppName: { fontFamily: FontFamily.display, fontSize: FontSize.xl, color: Colors.surface },
  cardTagline: { fontFamily: FontFamily.regular, fontSize: FontSize.xs, color: 'rgba(255,255,255,0.7)' },
  cardEmoji: { fontSize: 36 },
  cardSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.base,
  },
  cardAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardAvatarText: { fontFamily: FontFamily.bold, fontSize: FontSize.lg, color: Colors.primary },
  cardName: { fontFamily: FontFamily.bold, fontSize: FontSize.md, color: Colors.textPrimary },
  cardWeek: { fontFamily: FontFamily.regular, fontSize: FontSize.sm, color: Colors.textMuted },
  cardDivider: { height: 1, backgroundColor: Colors.border, marginHorizontal: Spacing.base },
  cardBlock: { padding: Spacing.base, gap: Spacing.sm },
  blockTitle: { fontFamily: FontFamily.semiBold, fontSize: FontSize.sm, color: Colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.8 },
  riskRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  blockSub: { fontFamily: FontFamily.regular, fontSize: FontSize.xs, color: Colors.textMuted },
  dataRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dataLabel: { fontFamily: FontFamily.regular, fontSize: FontSize.sm, color: Colors.textMuted },
  dataValue: { fontFamily: FontFamily.semiBold, fontSize: FontSize.sm, color: Colors.textPrimary },
  noData: { fontFamily: FontFamily.regular, fontSize: FontSize.sm, color: Colors.textMuted, textAlign: 'center', paddingVertical: Spacing.sm },
  cardFooter: {
    backgroundColor: Colors.background,
    padding: Spacing.md,
    alignItems: 'center',
  },
  cardFooterText: { fontFamily: FontFamily.regular, fontSize: FontSize.xs, color: Colors.textMuted },
});
