// app/(chw)/patients.tsx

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
      <View style={[styles.patientAvatar, { backgroundColor: colors.bg }]}>
        <Text style={[styles.patientAvatarText, { color: colors.text }]}>
          {patient.fullName.charAt(0)}
        </Text>
      </View>

      <View style={styles.patientInfo}>
        <Text style={styles.patientName}>{patient.fullName}</Text>
        <Text style={styles.patientMeta}>
          Week {patient.gestationalWeek} · Last activity {lastActiveStr}
        </Text>
        <RiskPill level={patient.riskStatus} size="sm" />
      </View>

      <Text style={styles.patientArrow}>›</Text>
    </TouchableOpacity>
  );
});

export default function PatientsListScreen() {
  const router = useRouter();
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

    return [...list].sort((a, b) => {
      if (a.riskStatus === 'red' && b.riskStatus !== 'red') return -1;
      if (b.riskStatus === 'red' && a.riskStatus !== 'red') return 1;
      return 0;
    });
  }, [patients, search, activeFilter]);

  const handlePatientPress = useCallback((id: string) => {
    router.push(`/(chw)/patient-detail?id=${id}` as any);
  }, [router]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>All Patients</Text>
      </View>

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
    paddingHorizontal: Spacing.base,
    paddingTop: Platform.OS === 'web' ? Spacing.lg : 52,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitle: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.xl,
    color: Colors.textPrimary,
  },
  searchRow: {
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.input,
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
    ...Shadow.sm,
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