// app/(chw)/patients.tsx

import React, { useState, memo, useCallback, useMemo, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Platform,
  Animated,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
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
import { Search, ChevronRight, UserX } from 'lucide-react-native';
import { SkeletonCard } from '@/components/ui/SkeletonLoader';

const FILTER_TABS = ['All', 'Red', 'Yellow', 'Green'];

const FILTER_COLORS: Record<string, string> = {
  All: Colors.secondary,
  Red: Colors.danger,
  Yellow: Colors.warning,
  Green: Colors.success,
};

// ── Patient Card ──────────────────────────────────────────────
const PatientCard = memo(({
  patient,
  onPress,
  index,
}: {
  patient: PatientSummary;
  onPress: () => void;
  index: number;
}) => {
  const colors = getRiskColors(patient.riskStatus);
  const isRed = patient.riskStatus === 'red';

  const slideAnim = useRef(new Animated.Value(24)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 400,
        delay: index * 60,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        friction: 7,
        tension: 70,
        delay: index * 60,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const lastActiveStr = useMemo(() => {
    if (!patient.lastCheckIn) return 'Never checked in';
    const date = new Date(patient.lastCheckIn);
    if (isNaN(date.getTime())) return 'Never checked in';
    return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
      + ' · ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }, [patient.lastCheckIn]);

  return (
    <Animated.View style={{ opacity: opacityAnim, transform: [{ translateY: slideAnim }] }}>
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.82}
        style={[styles.patientCard, isRed && styles.patientCardRed]}
      >
        {isRed && <View style={styles.redAccentBar} />}

        <View style={[styles.patientAvatar, { backgroundColor: colors.bg }]}>
          <Text style={[styles.patientAvatarText, { color: colors.text }]}>
            {patient.fullName.charAt(0)}
          </Text>
        </View>

        <View style={styles.patientInfo}>
          <Text style={styles.patientName}>{patient.fullName}</Text>
          <Text style={styles.patientMeta}>
            Week {patient.gestationalWeek}  ·  {lastActiveStr}
          </Text>
          <RiskPill level={patient.riskStatus} size="sm" />
        </View>

        <ChevronRight size={20} color={Colors.textMuted} strokeWidth={2} />
      </TouchableOpacity>
    </Animated.View>
  );
});

// ── Screen ────────────────────────────────────────────────────
export default function PatientsListScreen() {
  const router = useRouter();
  const { patients, setPatients } = useCHWStore();

  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const fetchPatients = async () => {
        try {
          const data = await chwService.getPatients();
          if (active) {
            setPatients(data);
          }
        } catch (e) {
          console.error('Error fetching patients:', e);
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      };
      fetchPatients();
      return () => {
        active = false;
      };
    }, [setPatients])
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

    return [...list].sort((a, b) => {
      const order: Record<string, number> = { red: 0, yellow: 1, green: 2 };
      return (order[a.riskStatus] ?? 3) - (order[b.riskStatus] ?? 3);
    });
  }, [patients, search, activeFilter]);

  const handlePatientPress = useCallback((id: string) => {
    router.push(`/(chw)/patient-detail?id=${id}` as any);
  }, [router]);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>All Patients</Text>
        <Text style={styles.headerCount}>{patients.length} registered</Text>
      </View>

      {/* Search */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Search size={18} color={Colors.textMuted} strokeWidth={2} />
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
              activeFilter === tab && { backgroundColor: FILTER_COLORS[tab], borderColor: FILTER_COLORS[tab] },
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

      {/* List */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <View style={{ gap: Spacing.sm }}>
            <SkeletonCard />
            <SkeletonCard style={{ opacity: 0.7 }} />
            <SkeletonCard style={{ opacity: 0.4 }} />
          </View>
        ) : filtered.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconWrap}>
              <UserX size={36} color={Colors.textMuted} strokeWidth={1.5} />
            </View>
            <Text style={styles.emptyTitle}>No patients found</Text>
            <Text style={styles.emptyBody}>
              {search ? `No results for "${search}"` : 'No patients match this filter'}
            </Text>
          </View>
        ) : (
          filtered.map((patient, i) => (
            <PatientCard
              key={patient.id}
              patient={patient}
              index={i}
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
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(243, 244, 246, 0.8)',
    ...Shadow.sm,
  },
  headerTitle: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.xl,
    color: Colors.textPrimary,
  },
  headerCount: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    marginTop: 2,
  },
  searchRow: {
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
    ...Shadow.sm,
    minHeight: 48,
  },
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
    paddingTop: Spacing.xs,
  },

  // Patient card
  patientCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.base,
    gap: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadow.sm,
    overflow: 'hidden',
  },
  patientCardRed: {
    borderColor: Colors.danger + '60',
    borderWidth: 1.5,
    backgroundColor: '#FFF8F8',
  },
  redAccentBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    backgroundColor: Colors.danger,
    borderTopLeftRadius: Radius.xl,
    borderBottomLeftRadius: Radius.xl,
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

  // Empty
  emptyState: {
    alignItems: 'center',
    paddingVertical: Spacing.xxxl,
    gap: Spacing.md,
  },
  emptyIconWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  emptyTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
  },
  emptyBody: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    textAlign: 'center',
  },
});