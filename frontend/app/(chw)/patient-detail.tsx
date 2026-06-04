// app/(chw)/patient-detail.tsx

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

const TABS = ['Overview', 'History', 'Scans', 'Clinical'];

const MOCK_PATIENT = {
  name: 'Amina Yusuf',
  age: 28,
  week: 20,
  level: 'act_now' as RiskLevel,
  phone: '+2348001111111',
  lastCheckIn: '3 hours ago',
  riskSummary: 'Patient reported severe headache, hand and face swelling. BP readings elevated over past 3 days.',
  events: [
    { icon: '🎙', title: 'Voice Check-in', sub: 'Severe headache, face swelling', time: '3 hours ago', level: 'act_now' as RiskLevel },
    { icon: '💓', title: 'BP Scan', sub: '148/96 mmHg · HR 94 bpm', time: 'Today, 7:00 AM', level: 'act_now' as RiskLevel },
    { icon: '💓', title: 'BP Scan', sub: '140/90 mmHg · HR 88 bpm', time: 'Yesterday', level: 'watch' as RiskLevel },
  ],
  bpHistory: [
    { date: 'Today', value: '148/96', level: 'act_now' as RiskLevel },
    { date: 'Yesterday', value: '140/90', level: 'watch' as RiskLevel },
    { date: '2 days ago', value: '128/82', level: 'watch' as RiskLevel },
    { date: '3 days ago', value: '118/76', level: 'low' as RiskLevel },
  ],
  clinicalReadings: [
    {
      date: 'Last week',
      bp: '120/78',
      weight: '72 kg',
      fundal: '20 cm',
      fhr: '142 bpm',
      notes: 'Normal visit. Advised iron supplementation.',
    },
  ],
};

export default function PatientDetailScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('Overview');
  const riskColors = getRiskColors(MOCK_PATIENT.level);

  const handleAddReading = useCallback(() => {
    router.push('/(chw)/clinical-input' as any);
  }, [router]);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: riskColors.bg }]}>
        <TouchableOpacity
          onPress={() => router.canGoBack() ? router.back() : router.replace('/(chw)/chw-home' as any)}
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
        >
          <Text style={styles.callBtnText}>📞</Text>
        </TouchableOpacity>
      </View>

      {/* Patient Info */}
      <View style={[styles.patientBanner, { backgroundColor: riskColors.bg }]}>
        <View style={[styles.avatar, { backgroundColor: riskColors.color + '30' }]}>
          <Text style={[styles.avatarText, { color: riskColors.color }]}>
            {MOCK_PATIENT.name.charAt(0)}
          </Text>
        </View>
        <View style={styles.patientInfo}>
          <Text style={styles.patientName}>{MOCK_PATIENT.name}</Text>
          <Text style={styles.patientMeta}>
            Age {MOCK_PATIENT.age} · Week {MOCK_PATIENT.week}
          </Text>
          <Text style={styles.patientMeta}>
            Last check-in: {MOCK_PATIENT.lastCheckIn}
          </Text>
        </View>
        <RiskPill level={MOCK_PATIENT.level} />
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
              <RiskPill level={MOCK_PATIENT.level} size="lg" />
              <Text style={[styles.riskSummary, { color: riskColors.text }]}>
                {MOCK_PATIENT.riskSummary}
              </Text>
              {MOCK_PATIENT.level === 'act_now' && (
                <Button
                  label="📞 Call Patient Now"
                  onPress={() => {}}
                  variant="danger"
                  fullWidth
                />
              )}
            </Card>

            {/* Recent Events */}
            <Text style={styles.sectionTitle}>Recent Events</Text>
            {MOCK_PATIENT.events.map((e, i) => {
              const ec = getRiskColors(e.level);
              return (
                <Card key={i} style={styles.eventCard} variant="outlined">
                  <View style={styles.eventRow}>
                    <Text style={styles.eventIcon}>{e.icon}</Text>
                    <View style={styles.eventText}>
                      <Text style={styles.eventTitle}>{e.title}</Text>
                      <Text style={styles.eventSub}>{e.sub}</Text>
                      <Text style={styles.eventTime}>{e.time}</Text>
                    </View>
                    <RiskPill level={e.level} size="sm" />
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
            {MOCK_PATIENT.events.map((e, i) => {
              const ec = getRiskColors(e.level);
              return (
                <View key={i} style={styles.timelineRow}>
                  <View style={styles.timelineLine}>
                    <View style={[styles.timelineDot, { backgroundColor: ec.color }]} />
                    {i < MOCK_PATIENT.events.length - 1 && (
                      <View style={styles.timelineConnector} />
                    )}
                  </View>
                  <Card style={styles.timelineCard} variant="outlined">
                    <Text style={styles.eventTitle}>{e.icon} {e.title}</Text>
                    <Text style={styles.eventSub}>{e.sub}</Text>
                    <Text style={styles.eventTime}>{e.time}</Text>
                  </Card>
                </View>
              );
            })}
          </View>
        )}

        {/* ── Scans Tab ── */}
        {activeTab === 'Scans' && (
          <View style={styles.tabContent}>
            <Text style={styles.sectionTitle}>BP History</Text>
            {MOCK_PATIENT.bpHistory.map((bp, i) => {
              const bc = getRiskColors(bp.level);
              return (
                <Card key={i} style={styles.scanRow} variant="outlined">
                  <Text style={styles.scanIcon}>💓</Text>
                  <View style={styles.scanText}>
                    <Text style={styles.eventTitle}>{bp.value} mmHg</Text>
                    <Text style={styles.eventTime}>{bp.date}</Text>
                  </View>
                  <RiskPill level={bp.level} size="sm" />
                </Card>
              );
            })}
          </View>
        )}

        {/* ── Clinical Tab ── */}
        {activeTab === 'Clinical' && (
          <View style={styles.tabContent}>
            <Text style={styles.sectionTitle}>Clinical Readings</Text>
            {MOCK_PATIENT.clinicalReadings.map((r, i) => (
              <Card key={i} style={styles.clinicalCard}>
                <Text style={styles.clinicalDate}>{r.date}</Text>
                <View style={styles.clinicalGrid}>
                  <View style={styles.clinicalItem}>
                    <Text style={styles.clinicalLabel}>BP</Text>
                    <Text style={styles.clinicalValue}>{r.bp}</Text>
                  </View>
                  <View style={styles.clinicalItem}>
                    <Text style={styles.clinicalLabel}>Weight</Text>
                    <Text style={styles.clinicalValue}>{r.weight}</Text>
                  </View>
                  <View style={styles.clinicalItem}>
                    <Text style={styles.clinicalLabel}>Fundal</Text>
                    <Text style={styles.clinicalValue}>{r.fundal}</Text>
                  </View>
                  <View style={styles.clinicalItem}>
                    <Text style={styles.clinicalLabel}>FHR</Text>
                    <Text style={styles.clinicalValue}>{r.fhr}</Text>
                  </View>
                </View>
                <Text style={styles.clinicalNotes}>📝 {r.notes}</Text>
              </Card>
            ))}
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