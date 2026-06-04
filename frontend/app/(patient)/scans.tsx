// app/(patient)/scans.tsx

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Card } from '@/components/ui/Card';
import { RiskPill } from '@/components/ui/RiskPill';
import {
  Colors,
  FontFamily,
  FontSize,
  Spacing,
  Radius,
  Shadow,
} from '@/constants/theme';
import { Routes } from '@/constants/routes';
import { BottomTabBar } from '@/components/ui/BottomTabBar';

export default function ScansScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Scans</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* BP Scan */}
        <TouchableOpacity
          onPress={() => router.push(Routes.bpScan as any)}
          activeOpacity={0.85}
          style={styles.scanCard}
        >
          <View style={[styles.scanIconBg, { backgroundColor: Colors.riskActNow }]}>
            <Text style={styles.scanEmoji}>💓</Text>
          </View>
          <View style={styles.scanText}>
            <Text style={styles.scanTitle}>Blood Pressure Scan</Text>
            <Text style={styles.scanSub}>20-second fingertip scan</Text>
            <RiskPill level="watch" size="sm" />
          </View>
          <View style={styles.scanMeta}>
            <Text style={styles.scanValue}>128/82</Text>
            <Text style={styles.scanDate}>Today</Text>
            <Text style={styles.arrow}>›</Text>
          </View>
        </TouchableOpacity>

        {/* Anemia Scan */}
        <TouchableOpacity
          onPress={() => router.push(Routes.anemiaScan as any)}
          activeOpacity={0.85}
          style={styles.scanCard}
        >
          <View style={[styles.scanIconBg, { backgroundColor: Colors.riskWatch }]}>
            <Text style={styles.scanEmoji}>👁</Text>
          </View>
          <View style={styles.scanText}>
            <Text style={styles.scanTitle}>Anemia Scan</Text>
            <Text style={styles.scanSub}>Eyelid photo analysis</Text>
            <RiskPill level="low" size="sm" />
          </View>
          <View style={styles.scanMeta}>
            <Text style={styles.scanValue}>Normal</Text>
            <Text style={styles.scanDate}>Yesterday</Text>
            <Text style={styles.arrow}>›</Text>
          </View>
        </TouchableOpacity>

        {/* History */}
        <Text style={styles.sectionTitle}>Recent Scan History</Text>
        {[
          { icon: '💓', title: 'BP Scan', value: '128/82 mmHg', date: 'Today, 9:14 AM', level: 'watch' },
          { icon: '👁', title: 'Anemia Scan', value: 'Normal', date: 'Yesterday', level: 'low' },
          { icon: '💓', title: 'BP Scan', value: '118/76 mmHg', date: '2 days ago', level: 'low' },
          { icon: '💓', title: 'BP Scan', value: '132/85 mmHg', date: '4 days ago', level: 'watch' },
        ].map((item, i) => (
          <Card key={i} style={styles.historyCard} variant="outlined">
            <Text style={styles.histItemIcon}>{item.icon}</Text>
            <View style={styles.histItemText}>
              <Text style={styles.histItemTitle}>{item.title}</Text>
              <Text style={styles.histItemDate}>{item.date}</Text>
            </View>
            <View style={styles.histItemRight}>
              <Text style={styles.histItemValue}>{item.value}</Text>
              <RiskPill level={item.level as any} size="sm" />
            </View>
          </Card>
        ))}
      </ScrollView>

      <BottomTabBar active="scans" />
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
  headerTitle: { fontFamily: FontFamily.bold, fontSize: FontSize.xl, color: Colors.textPrimary },
  scroll: { flex: 1 },
  content: { padding: Spacing.base, gap: Spacing.md, paddingBottom: Spacing.xxxl },
  scanCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.card,
    padding: Spacing.base,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    ...Shadow.md,
  },
  scanIconBg: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanEmoji: { fontSize: 26 },
  scanText: { flex: 1, gap: 4 },
  scanTitle: { fontFamily: FontFamily.semiBold, fontSize: FontSize.base, color: Colors.textPrimary },
  scanSub: { fontFamily: FontFamily.regular, fontSize: FontSize.xs, color: Colors.textMuted },
  scanMeta: { alignItems: 'flex-end', gap: 4 },
  scanValue: { fontFamily: FontFamily.bold, fontSize: FontSize.md, color: Colors.textPrimary },
  scanDate: { fontFamily: FontFamily.regular, fontSize: FontSize.xs, color: Colors.textMuted },
  arrow: { fontSize: 20, color: Colors.textMuted },
  sectionTitle: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginTop: Spacing.sm,
  },
  historyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
  },
  histItemIcon: { fontSize: 22 },
  histItemText: { flex: 1 },
  histItemTitle: { fontFamily: FontFamily.medium, fontSize: FontSize.sm, color: Colors.textPrimary },
  histItemDate: { fontFamily: FontFamily.regular, fontSize: FontSize.xs, color: Colors.textMuted },
  histItemRight: { alignItems: 'flex-end', gap: 4 },
  histItemValue: { fontFamily: FontFamily.semiBold, fontSize: FontSize.sm, color: Colors.textPrimary },
});
