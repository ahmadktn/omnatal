// app/(chw)/index.tsx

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
import { Routes } from '@/constants/routes';
import { useAuthStore } from '@/store/authStore';
import { useCHWStore } from '@/store/chwStore';
import { chwService } from '@/services/chwService';
import { PatientSummary } from '@/types';
import {
  Hand,
  AlertCircle,
  LogOut,
  Search,
  ChevronRight,
  Users,
  UserX,
  Phone,
} from 'lucide-react-native';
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
        {/* Red left accent bar */}
        {isRed && <View style={styles.redAccentBar} />}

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
            Week {patient.gestationalWeek}  ·  {lastActiveStr}
          </Text>
          <RiskPill level={patient.riskStatus} size="sm" />
        </View>

        {/* Arrow */}
        <ChevronRight size={20} color={Colors.textMuted} strokeWidth={2} />
      </TouchableOpacity>
    </Animated.View>
  );
});

// ── Screen ────────────────────────────────────────────────────
export default function CHWHomeScreen() {
  const router = useRouter();
  const { user, logout } = useAuthStore();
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

    return [...list].sort((a, b) => {
      const order: Record<string, number> = { red: 0, yellow: 1, green: 2 };
      return (order[a.riskStatus] ?? 3) - (order[b.riskStatus] ?? 3);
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
      {/* ── Header ── */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Good morning,</Text>
          <View style={styles.nameRow}>
            <Text style={styles.name}>{firstName}</Text>
            <Hand size={20} color="rgba(255,255,255,0.8)" style={{ marginLeft: 6, marginTop: 2 }} />
          </View>
        </View>
        <View style={styles.headerRight}>
          {redCount > 0 && (
            <View style={styles.alertBadge}>
              <AlertCircle size={14} color={Colors.surface} strokeWidth={2.5} style={{ marginRight: 4 }} />
              <Text style={styles.alertBadgeText}>
                {redCount} Alert{redCount > 1 ? 's' : ''}
              </Text>
            </View>
          )}
          <TouchableOpacity
            onPress={handleLogout}
            style={styles.logoutBtn}
            activeOpacity={0.7}
          >
            <LogOut size={18} color={Colors.surface} strokeWidth={2} />
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Stats Row ── */}
      <View style={styles.statsRow}>
        {[
          { label: 'Total', value: patients.length, color: Colors.surface, textColor: 'rgba(255,255,255,0.7)', numColor: Colors.surface, bg: 'rgba(255,255,255,0.12)' },
          { label: 'Critical', value: patients.filter(p => p.riskStatus === 'red').length, color: Colors.danger, textColor: Colors.danger, numColor: Colors.danger, bg: Colors.riskActNow },
          { label: 'Watch', value: patients.filter(p => p.riskStatus === 'yellow').length, color: Colors.warning, textColor: Colors.warning, numColor: Colors.warning, bg: Colors.riskWatch },
          { label: 'Safe', value: patients.filter(p => p.riskStatus === 'green').length, color: Colors.success, textColor: Colors.success, numColor: Colors.success, bg: Colors.riskLow },
        ].map((stat) => (
          <View key={stat.label} style={[styles.statCard, { backgroundColor: stat.bg }]}>
            <Text style={[styles.statNumber, { color: stat.numColor }]}>{stat.value}</Text>
            <Text style={[styles.statLabel, { color: stat.textColor }]}>{stat.label}</Text>
          </View>
        ))}
      </View>

      {/* ── Search ── */}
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

      {/* ── Filter Pills ── */}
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

      {/* ── Patient List ── */}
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
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
    flexDirection: 'row',
    alignItems: 'center',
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
  statsRow: {
    flexDirection: 'row',
    padding: Spacing.base,
    gap: Spacing.sm,
    backgroundColor: Colors.secondary,
    paddingBottom: Spacing.xl,
  },
  statCard: {
    flex: 1,
    borderRadius: Radius.card,
    padding: Spacing.sm,
    alignItems: 'center',
  },
  statNumber: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.xl,
  },
  statLabel: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.xs,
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
    borderRadius: Radius.xl,
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
    ...Shadow.md,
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

  // Empty state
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