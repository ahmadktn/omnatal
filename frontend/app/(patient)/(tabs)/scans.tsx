// app/(patient)/scans.tsx

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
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
import { getRiskHistory } from '@/services/riskService';
import { getBPHistory, getAnemiaHistory } from '@/db/patientDb';
import { useAuthStore } from '@/store/authStore';
import { patientService } from '@/services/patientService';
import { Activity, Eye, FileText, SearchX, ChevronRight } from 'lucide-react-native';
import { formatDate } from '@/utils/date';

export default function ScansScreen() {
  const router = useRouter();
  const [scanHistory, setScanHistory] = useState<any[]>([]);
  const [latestBp, setLatestBp] = useState<any>(null);
  const [latestAnemia, setLatestAnemia] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuthStore();

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const load = async () => {
        try {
          await patientService.pullSync().catch(console.error);
          
          const history = await getRiskHistory();
          const data = Array.isArray(history) 
            ? history 
            : [];
          if (active) {
            setScanHistory(data.slice(0, 10));
          }

          if (user) {
            const [bpScans, anemiaScans] = await Promise.all([
              getBPHistory(user.id, 1),
              getAnemiaHistory(user.id, 1)
            ]);
            if (active) {
              if (bpScans.length > 0) setLatestBp(bpScans[0]);
              else setLatestBp(null);
              if (anemiaScans.length > 0) setLatestAnemia(anemiaScans[0]);
              else setLatestAnemia(null);
            }
          }
        } catch {
          if (active) {
            setScanHistory([]);
          }
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      };
      load();
      return () => {
        active = false;
      };
    }, [user])
  );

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
            <Activity size={26} color={Colors.riskActNowText} />
          </View>
          <View style={styles.scanText}>
            <Text style={styles.scanTitle}>Blood Pressure Scan</Text>
            <Text style={styles.scanSub}>20-second fingertip scan</Text>
            <RiskPill level={latestBp ? latestBp.riskFlag : "low"} size="sm" />
          </View>
          <View style={styles.scanMeta}>
            <Text style={styles.scanValue}>{latestBp ? `${latestBp.systolic}/${latestBp.diastolic}` : '--/--'}</Text>
            <Text style={styles.scanDate}>
              {latestBp ? formatDate(latestBp.timestamp) : 'No scans'}
            </Text>
            <ChevronRight size={20} color={Colors.textMuted} />
          </View>
        </TouchableOpacity>

        {/* Anemia Scan */}
        <TouchableOpacity
          onPress={() => router.push(Routes.anemiaScan as any)}
          activeOpacity={0.85}
          style={styles.scanCard}
        >
          <View style={[styles.scanIconBg, { backgroundColor: Colors.riskWatch }]}>
            <Eye size={26} color={Colors.riskWatchText} />
          </View>
          <View style={styles.scanText}>
            <Text style={styles.scanTitle}>Anemia Scan</Text>
            <Text style={styles.scanSub}>Eyelid photo analysis</Text>
            <RiskPill level={latestAnemia ? latestAnemia.riskFlag : "low"} size="sm" />
          </View>
          <View style={styles.scanMeta}>
            <Text style={styles.scanValue}>{latestAnemia ? latestAnemia.level : '--'}</Text>
            <Text style={styles.scanDate}>
              {latestAnemia ? formatDate(latestAnemia.timestamp) : 'No scans'}
            </Text>
            <ChevronRight size={20} color={Colors.textMuted} />
          </View>
        </TouchableOpacity>

        {/* History */}
        <Text style={styles.sectionTitle}>Recent Scan History</Text>
        
        {loading ? (
          <View style={{ padding: 32,
            alignItems: 'center' }}>
            <ActivityIndicator 
              color={Colors.primary} />
          </View>
        ) : scanHistory.length === 0 ? (
          <View style={{ padding: 32,
            alignItems: 'center', gap: 12 }}>
            <SearchX size={48} color={Colors.textMuted} />
            <Text style={{
              fontFamily: FontFamily.semiBold,
              fontSize: FontSize.base,
              color: Colors.textPrimary,
              textAlign: 'center' }}>
              No scan history yet
            </Text>
            <Text style={{
              fontFamily: FontFamily.regular,
              fontSize: FontSize.sm,
              color: Colors.textMuted,
              textAlign: 'center' }}>
              Take your first BP or anemia scan
              to see results here
            </Text>
          </View>
        ) : (
          scanHistory.map((item: any, i: number) => (
            <Card key={i} 
              style={styles.historyCard} 
              variant="outlined">
              <View style={styles.histItemIcon}>
                <FileText size={20} color={Colors.primary} />
              </View>
              <View style={styles.histItemText}>
                <Text style={styles.histItemTitle}>
                  Risk Evaluation
                </Text>
                <Text style={styles.histItemDate}>
                  {item.created_at ? formatDate(item.created_at) : 'Unknown date'}
                </Text>
              </View>
              <View style={styles.histItemRight}>
                <Text style={styles.histItemValue}>
                  {item.level ?? 'N/A'}
                </Text>
                <RiskPill
                  level={
                    item.level === 'red'
                      ? 'act_now'
                      : item.level === 'yellow' || item.level === 'orange'
                        ? 'watch'
                        : 'low'
                  }
                  size="sm"
                />
              </View>
            </Card>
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
  scanText: { flex: 1, gap: 4 },
  scanTitle: { fontFamily: FontFamily.semiBold, fontSize: FontSize.base, color: Colors.textPrimary },
  scanSub: { fontFamily: FontFamily.regular, fontSize: FontSize.xs, color: Colors.textMuted },
  scanMeta: { alignItems: 'flex-end', gap: 4, marginRight: 4 },
  scanValue: { fontFamily: FontFamily.bold, fontSize: FontSize.md, color: Colors.textPrimary },
  scanDate: { fontFamily: FontFamily.regular, fontSize: FontSize.xs, color: Colors.textMuted },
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
  histItemIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  histItemText: { flex: 1 },
  histItemTitle: { fontFamily: FontFamily.medium, fontSize: FontSize.sm, color: Colors.textPrimary },
  histItemDate: { fontFamily: FontFamily.regular, fontSize: FontSize.xs, color: Colors.textMuted },
  histItemRight: { alignItems: 'flex-end', gap: 4 },
  histItemValue: { fontFamily: FontFamily.semiBold, fontSize: FontSize.sm, color: Colors.textPrimary },
});
