import React, { useState, memo, useCallback, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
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
import { RiskLevel } from '@/types';
import { chwService } from '@/services/chwService';

const TABS = ['Overview', 'History', 'Scans', 'Clinical'];

export default function PatientDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [activeTab, setActiveTab] = useState('Overview');
  const [patient, setPatient] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    const fetchDetail = async () => {
      try {
        const data = await chwService.getPatientDetail(id);
        setPatient(data);
      } catch (e) {
        console.error('Error fetching patient detail:', e);
      } finally {
        setLoading(false);
      }
    };
    fetchDetail();
  }, [id]);

  const riskColors = useMemo(() => 
    getRiskColors(patient?.riskLevel || 'green'),
    [patient?.riskLevel]
  );

  const handleAddReading = useCallback(() => {
    router.push(`/(chw)/clinical-input?patientId=${id}` as any);
  }, [router, id]);

  const handleCall = useCallback(() => {
    if (patient?.phoneNumber) {
      Linking.openURL(`tel:${patient.phoneNumber}`);
    }
  }, [patient?.phoneNumber]);

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (!patient) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text>Patient not found</Text>
      </View>
    );
  }

  const lastCheckInStr = patient.timeline?.[0] 
    ? new Date(patient.timeline[0].timestamp).toLocaleDateString()
    : 'No activity';

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: riskColors.bg }]}>
        <TouchableOpacity
          onPress={() => router.canGoBack() ? router.back() : router.replace('/(chw)/')}
          style={styles.backBtn}
        >
          <Text style={[styles.backText, { color: riskColors.text }]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: riskColors.text }]}>
          Patient Detail
        </Text>
        <TouchableOpacity
          style={styles.callBtn}
          activeOpacity={0.7}
          onPress={handleCall}
        >
          <Text style={styles.callBtnText}>📞</Text>
        </TouchableOpacity>
      </View>

      {/* Patient Info */}
      <View style={[styles.patientBanner, { backgroundColor: riskColors.bg }]}>
        <View style={[styles.avatar, { backgroundColor: riskColors.color + '30' }]}>
          <Text style={[styles.avatarText, { color: riskColors.color }]}>
            {patient.fullName.charAt(0)}
          </Text>
        </View>
        <View style={styles.patientInfo}>
          <Text style={styles.patientName}>{patient.fullName}</Text>
          <Text style={styles.patientMeta}>
            Age {patient.age} · Week {patient.gestationalWeek}
          </Text>
          <Text style={styles.patientMeta}>
            Last activity: {lastCheckInStr}
          </Text>
        </View>
        <RiskPill level={patient.riskLevel} />
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {TABS.map(tab => (
          <TouchableOpacity
            key={tab}
            onPress={() => setActiveTab(tab)}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            activeOpacity={0.7}
          >
            <Text style={[
              styles.tabText,
              activeTab === tab && styles.tabTextActive,
            ]}>
              {tab}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Overview Tab ── */}
        {activeTab === 'Overview' && (
          <View style={styles.tabContent}>
            {/* Risk Card */}
            <Card style={[styles.riskCard, { backgroundColor: riskColors.bg }]} variant="flat">
              <RiskPill level={patient.riskLevel} size="lg" />
              <Text style={[styles.riskSummary, { color: riskColors.text }]}>
                {patient.riskLevel === 'red' ? 'CRITICAL: Follow up immediately.' : patient.riskLevel === 'yellow' ? 'WATCH: Monitor signs closely.' : 'LOW RISK: Routine monitoring.'}
              </Text>
              {patient.riskLevel === 'red' && (
                <Button
                  label="📞 Call Patient Now"
                  onPress={handleCall}
                  variant="danger"
                  fullWidth
                />
              )}
            </Card>

            {/* Recent Events */}
            <Text style={styles.sectionTitle}>Recent Events</Text>
            {patient.timeline.slice(0, 5).map((e: any, i: number) => {
              const ec = getRiskColors(e.level as RiskLevel);
              return (
                <Card key={i} style={styles.eventCard} variant="outlined">
                  <View style={styles.eventRow}>
                    <Text style={styles.eventIcon}>{e.icon}</Text>
                    <View style={styles.eventText}>
                      <Text style={styles.eventTitle}>{e.title}</Text>
                      <Text style={styles.eventSub}>{e.summary}</Text>
                      <Text style={styles.eventTime}>{new Date(e.timestamp).toLocaleString()}</Text>
                    </View>
                    <RiskPill level={e.level as RiskLevel} size="sm" />
                  </View>
                </Card>
              );
            })}
          </View>
        )}

        {/* ── History Tab ── */}
        {activeTab === 'History' && (
          <View style={styles.tabContent}>
            <Text style={styles.sectionTitle}>Full Timeline</Text>
            {patient.timeline.map((e: any, i: number) => {
              const ec = getRiskColors(e.level as RiskLevel);
              return (
                <View key={i} style={styles.timelineRow}>
                  <View style={styles.timelineLine}>
                    <View style={[styles.timelineDot, { backgroundColor: ec.color }]} />
                    {i < patient.timeline.length - 1 && (
                      <View style={styles.timelineConnector} />
                    )}
                  </View>
                  <Card style={styles.timelineCard} variant="outlined">
                    <Text style={styles.eventTitle}>{e.icon} {e.title}</Text>
                    <Text style={styles.eventSub}>{e.summary}</Text>
                    <Text style={styles.eventTime}>{new Date(e.timestamp).toLocaleString()}</Text>
                  </Card>
                </View>
              );
            })}
          </View>
        )}

        {/* ── Scans Tab ── */}
        {activeTab === 'Scans' && (
          <View style={styles.tabContent}>
            <Text style={styles.sectionTitle}>Scan History</Text>
            {patient.timeline.filter((e: any) => e.type.includes('scan')).map((s: any, i: number) => (
              <Card key={i} style={styles.scanRow} variant="outlined">
                <Text style={styles.scanIcon}>{s.icon}</Text>
                <View style={styles.scanText}>
                  <Text style={styles.eventTitle}>{s.summary}</Text>
                  <Text style={styles.eventTime}>{new Date(s.timestamp).toLocaleDateString()}</Text>
                </View>
                <RiskPill level={s.level as RiskLevel} size="sm" />
              </Card>
            ))}
          </View>
        )}

        {/* ── Clinical Tab ── */}
        {activeTab === 'Clinical' && (
          <View style={styles.tabContent}>
            <Text style={styles.sectionTitle}>Clinical Readings</Text>
            {patient.timeline.filter((e: any) => e.type === 'clinical').map((r: any, i: number) => (
              <Card key={i} style={styles.clinicalCard}>
                <Text style={styles.clinicalDate}>{new Date(r.timestamp).toLocaleDateString()}</Text>
                <Text style={styles.clinicalValue}>{r.summary}</Text>
              </Card>
            ))}
            {patient.timeline.filter((e: any) => e.type === 'clinical').length === 0 && (
              <Text style={{ textAlign: 'center', color: Colors.textMuted, marginTop: 20 }}>
                No clinical readings recorded yet.
              </Text>
            )}
          </View>
        )}
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity
        onPress={handleAddReading}
        style={styles.fab}
        activeOpacity={0.85}
      >
        <Text style={styles.fabText}>+ Add Reading</Text>
      </TouchableOpacity>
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
  callBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  callBtnText: { fontSize: 18 },
  patientBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.base,
    gap: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: FontFamily.bold, fontSize: FontSize.xl },
  patientInfo: { flex: 1 },
  patientName: { fontFamily: FontFamily.bold, fontSize: FontSize.md, color: Colors.textPrimary },
  patientMeta: { fontFamily: FontFamily.regular, fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
  tabs: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    marginTop: -Spacing.lg,
  },
  tab: {
    flex: 1,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: { borderBottomColor: Colors.secondary },
  tabText: { fontFamily: FontFamily.medium, fontSize: FontSize.sm, color: Colors.textMuted },
  tabTextActive: { color: Colors.secondary, fontFamily: FontFamily.semiBold },
  scroll: { flex: 1 },
  content: { paddingBottom: 100 },
  tabContent: { padding: Spacing.base, gap: Spacing.md },
  riskCard: { gap: Spacing.md },
  riskSummary: { fontFamily: FontFamily.regular, fontSize: FontSize.base, lineHeight: 22 },
  sectionTitle: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginTop: Spacing.xs,
  },
  eventCard: { gap: Spacing.xs },
  eventRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  eventIcon: { fontSize: 22, width: 32 },
  eventText: { flex: 1 },
  eventTitle: { fontFamily: FontFamily.semiBold, fontSize: FontSize.sm, color: Colors.textPrimary },
  eventSub: { fontFamily: FontFamily.regular, fontSize: FontSize.xs, color: Colors.textMuted },
  eventTime: { fontFamily: FontFamily.regular, fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
  timelineRow: { flexDirection: 'row', gap: Spacing.md },
  timelineLine: { alignItems: 'center', width: 20 },
  timelineDot: { width: 12, height: 12, borderRadius: 6, marginTop: Spacing.md },
  timelineConnector: { flex: 1, width: 2, backgroundColor: Colors.border, marginTop: 2 },
  timelineCard: { flex: 1, marginBottom: Spacing.md, gap: 4 },
  scanRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md },
  scanIcon: { fontSize: 22 },
  scanText: { flex: 1 },
  clinicalCard: { gap: Spacing.md },
  clinicalDate: { fontFamily: FontFamily.semiBold, fontSize: FontSize.base, color: Colors.textPrimary },
  clinicalGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  clinicalItem: {
    backgroundColor: Colors.background,
    borderRadius: Radius.sm,
    padding: Spacing.sm,
    minWidth: '40%',
    flex: 1,
  },
  clinicalLabel: { fontFamily: FontFamily.regular, fontSize: FontSize.xs, color: Colors.textMuted },
  clinicalValue: { fontFamily: FontFamily.bold, fontSize: FontSize.base, color: Colors.textPrimary, marginTop: 2 },
  clinicalNotes: { fontFamily: FontFamily.regular, fontSize: FontSize.sm, color: Colors.textMuted, fontStyle: 'italic' },
  fab: {
    position: 'absolute',
    bottom: Spacing.xl,
    right: Spacing.base,
    backgroundColor: Colors.secondary,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    elevation: 8,
    shadowColor: Colors.secondary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
  },
  fabText: { fontFamily: FontFamily.semiBold, fontSize: FontSize.base, color: Colors.surface },
});