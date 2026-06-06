// app/(chw)/index.tsx

import React, { useState, memo, useCallback, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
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
  Shadow,
  getRiskColors,
} from '@/constants/theme';
import { Routes } from '@/constants/routes';
import { useAuthStore } from '@/store/authStore';
import { useCHWStore } from '@/store/chwStore';
import { chwService } from '@/services/chwService';
import { PatientSummary } from '@/types';

const FILTER_TABS = ['All', 'Red', 'Yellow', 'Green'];

const PatientCard = memo(({
  patient,
  onPress,
}: {
  patient: PatientSummary;
  onPress: () => void;
}) => {
  const colors = getRiskColors(patient.riskStatus);
  const isRed = patient.riskStatus === 'red';

  const lastActiveStr = useMemo(() => {
    if (!patient.lastCheckIn) return 'Never';
    const date = new Date(patient.lastCheckIn);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }, [patient.lastCheckIn]);

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      style={[
        styles.patientCard,
        isRed && styles.patientCardRed,
      ]}
    >
      {/* Avatar */}
      <View style={[styles.patientAvatar, { backgroundColor: colors.bg }]}>
        <Text style={[styles.patientAvatarText, { color: colors.text }]}>
          {patient.fullName.charAt(0)}
        </Text>
      </View>

      {/* Info */}
      <View style={styles.patientInfo}>
        <Text style={styles.patientName}>{patient.fullName}</Text>
        <Text style={styles.patientMeta}>
          Week {patient.gestationalWeek} · Last activity {lastActiveStr}
        </Text>
        <RiskPill level={patient.riskStatus} size="sm" />
      </View>

      {/* Right */}
      <Text style={styles.patientArrow}>›</Text>
    </TouchableOpacity>
  );
});

export default function CHWHomeScreen() {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const { patients, setPatients } = useCHWStore();
  
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPatients = async () => {
      try {
        const data = await chwService.getPatients();
        setPatients(data);
      } catch (e) {
        console.error('Error fetching patients:', e);
      } finally {
        setLoading(false);
      }
    };
    fetchPatients();
  }, [setPatients]);

  const firstName = useMemo(() =>
    user?.fullName?.split(' ')[0] ?? 'Nurse',
    [user?.fullName]
  );

  const filtered = useMemo(() => {
    let list = patients;

    if (search.trim()) {
      list = list.filter(p =>
        p.fullName.toLowerCase().includes(search.toLowerCase())
      );
    }

    if (activeFilter === 'Red') list = list.filter(p => p.riskStatus === 'red');
    else if (activeFilter === 'Yellow') list = list.filter(p => p.riskStatus === 'yellow');
    else if (activeFilter === 'Green') list = list.filter(p => p.riskStatus === 'green');

    // Sort red alerts to top
    return [...list].sort((a, b) => {
      if (a.riskStatus === 'red' && b.riskStatus !== 'red') return -1;
      if (b.riskStatus === 'red' && a.riskStatus !== 'red') return 1;
      return 0;
    });
  }, [patients, search, activeFilter]);

  const redCount = useMemo(() =>
    patients.filter(p => p.riskStatus === 'red').length,
    [patients]
  );

  const handlePatientPress = useCallback((id: string) => {
    router.push(`/(chw)/patient-detail?id=${id}` as any);
  }, [router]);

  const handleLogout = useCallback(() => {
    logout();
    router.replace('/role-select');
  }, [logout, router]);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Good morning,</Text>
          <Text style={styles.name}>{firstName} 👋</Text>
        </View>
        <View style={styles.headerRight}>
          {redCount > 0 && (
            <View style={styles.alertBadge}>
              <Text style={styles.alertBadgeText}>
                🚨 {redCount} Alert{redCount > 1 ? 's' : ''}
              </Text>
            </View>
          )}
          <TouchableOpacity
            onPress={handleLogout}
            style={styles.logoutBtn}
            activeOpacity={0.7}
          >
            <Text style={styles.logoutText}>↩</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Stats Row */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{patients.length}</Text>
          <Text style={styles.statLabel}>Total</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: Colors.riskActNow }]}>
          <Text style={[styles.statNumber, { color: Colors.danger }]}>
            {patients.filter(p => p.riskStatus === 'red').length}
          </Text>
          <Text style={[styles.statLabel, { color: Colors.danger }]}>Critical</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: Colors.riskWatch }]}>
          <Text style={[styles.statNumber, { color: Colors.warning }]}>
            {patients.filter(p => p.riskStatus === 'yellow').length}
          </Text>
          <Text style={[styles.statLabel, { color: Colors.warning }]}>Watch</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: Colors.riskLow }]}>
          <Text style={[styles.statNumber, { color: Colors.success }]}>
            {patients.filter(p => p.riskStatus === 'green').length}
          </Text>
          <Text style={[styles.statLabel, { color: Colors.success }]}>Safe</Text>
        </View>
      </View>

      {/* Search */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search patients..."
            placeholderTextColor={Colors.textMuted}
            value={search}
            onChangeText={setSearch}
          />
        </View>
      </View>

      {/* Filter Pills */}
      <View style={styles.filterRow}>
        {FILTER_TABS.map(tab => (
          <TouchableOpacity
            key={tab}
            onPress={() => setActiveFilter(tab)}
            style={[
              styles.filterPill,
              activeFilter === tab && styles.filterPillActive,
            ]}
            activeOpacity={0.7}
          >
            <Text style={[
              styles.filterText,
              activeFilter === tab && styles.filterTextActive,
            ]}>
              {tab}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Patient List */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 40 }} />
        ) : filtered.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>🔍</Text>
            <Text style={styles.emptyText}>No patients found</Text>
          </View>
        ) : (
          filtered.map(patient => (
            <PatientCard
              key={patient.id}
              patient={patient}
              onPress={() => handlePatientPress(patient.id)}
            />
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.base,
    paddingTop: Platform.OS === 'web' ? Spacing.lg : 52,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.secondary,
  },
  greeting: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
    color: 'rgba(255,255,255,0.7)',
  },
  name: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.xl,
    color: Colors.surface,
  },
  headerRight: {
    alignItems: 'flex-end',
    gap: Spacing.sm,
  },
  alertBadge: {
    backgroundColor: Colors.danger,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.pill,
  },
  alertBadgeText: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.sm,
    color: Colors.surface,
  },
  logoutBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutText: { fontSize: 18, color: Colors.surface },
  statsRow: {
    flexDirection: 'row',
    padding: Spacing.base,
    gap: Spacing.sm,
    backgroundColor: Colors.secondary,
    paddingBottom: Spacing.xl,
  },
  statCard: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: Radius.card,
    padding: Spacing.sm,
    alignItems: 'center',
  },
  statNumber: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.xl,
    color: Colors.surface,
  },
  statLabel: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.xs,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 2,
  },
  searchRow: {
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    marginTop: -Spacing.lg,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.input,
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
    ...Shadow.md,
    minHeight: 48,
  },
  searchIcon: { fontSize: 18 },
  searchInput: {
    flex: 1,
    fontFamily: FontFamily.regular,
    fontSize: FontSize.base,
    color: Colors.textPrimary,
    paddingVertical: Spacing.md,
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.base,
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  filterPill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterPillActive: {
    backgroundColor: Colors.secondary,
    borderColor: Colors.secondary,
  },
  filterText: {
    fontFamily: FontFamily.medium,
    fontSize: FontSize.sm,
    color: Colors.textMuted,
  },
  filterTextActive: { color: Colors.surface },
  scroll: { flex: 1 },
  scrollContent: {
    paddingHorizontal: Spacing.base,
    paddingBottom: Spacing.xxxl,
    gap: Spacing.sm,
  },
  patientCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.card,
    padding: Spacing.base,
    gap: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadow.sm,
  },
  patientCardRed: {
    borderColor: Colors.danger,
    borderWidth: 2,
    backgroundColor: Colors.riskActNow,
  },
  patientAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  patientAvatarText: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.lg,
  },
  patientInfo: { flex: 1, gap: 4 },
  patientName: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.base,
    color: Colors.textPrimary,
  },
  patientMeta: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.xs,
    color: Colors.textMuted,
  },
  patientArrow: {
    fontSize: 24,
    color: Colors.textMuted,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: Spacing.xxxl,
    gap: Spacing.md,
  },
  emptyEmoji: { fontSize: 48 },
  emptyText: {
    fontFamily: FontFamily.medium,
    fontSize: FontSize.base,
    color: Colors.textMuted,
  },
});