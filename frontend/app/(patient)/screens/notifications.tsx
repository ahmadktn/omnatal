// app/(patient)/screens/notifications.tsx

import React, { useState, useEffect, memo, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Colors,
  FontFamily,
  FontSize,
  Spacing,
  Radius,
} from '@/constants/theme';
import { Routes } from '@/constants/routes';
import { getLatestRisk } from '@/services/riskService';
import { getBPHistory, getAnemiaHistory } from '@/db/patientDb';
import { useAuthStore } from '@/store/authStore';

const TABS = ['All', 'Alerts', 'Reminders'];

export default function NotificationsScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('All');
  const [liveNotifs, setLiveNotifs] = useState<any[]>([]);
  const [historyNotifs, setHistoryNotifs] = useState<any[]>([]);
  const { user } = useAuthStore();

  useEffect(() => {
    const checkRisk = async () => {
      try {
        const risk = await getLatestRisk();
        if (risk?.level === 'red' || risk?.level === 'yellow' || risk?.level === 'orange') {
          const isHigh = risk.level === 'red';
          const newNotif = {
            id: 'live_risk_' + (risk.id || Date.now()),
            type: 'alert',
            icon: isHigh ? '🚨' : '⚠️',
            title: isHigh
              ? 'Urgent: High Risk Detected'
              : 'Watch: Elevated Risk',
            message: risk.explanation ?? 'Your risk level has been updated.',
            time: 'Just now',
            read: false,
            route: Routes.riskDetail,
          };
          setLiveNotifs([newNotif]);
        }
      } catch {}
    };

    const loadHistory = async () => {
      if (!user) return;
      try {
        const bp = await getBPHistory(user.id, 5);
        const anemia = await getAnemiaHistory(user.id, 5);
        const notifs: any[] = [];
        bp.forEach((b: any) => {
          const date = new Date(b.timestamp);
          const dateStr = isNaN(date.getTime()) ? 'Unknown date' : date.toLocaleString();
          notifs.push({ id: `bp_${b.timestamp}`, type: 'result', icon: '💓', title: 'BP Scan Result Ready', message: `Your latest BP reading is ${b.systolic}/${b.diastolic} mmHg.`, time: dateStr, read: true, route: Routes.bpScan });
        });
        anemia.forEach((a: any) => {
          const date = new Date(a.timestamp);
          const dateStr = isNaN(date.getTime()) ? 'Unknown date' : date.toLocaleString();
          const levelLabel = a.level ? a.level.replace('_', ' ') : 'normal';
          notifs.push({ id: `anemia_${a.timestamp}`, type: 'result', icon: '👁', title: 'Anemia Scan Result', message: `Your anemia scan shows ${levelLabel} results.`, time: dateStr, read: true, route: Routes.anemiaScan });
        });
        notifs.sort((a, b) => {
          const tA = new Date(a.time).getTime();
          const tB = new Date(b.time).getTime();
          return (isNaN(tB) ? 0 : tB) - (isNaN(tA) ? 0 : tA);
        });
        setHistoryNotifs(notifs);
      } catch {}
    };

    checkRisk();
    loadHistory();
  }, [user]);

  const filtered = useMemo(() => {
    const all = [...liveNotifs, ...historyNotifs];
    return all.filter(n => {
      if (activeTab === 'All') return true;
      if (activeTab === 'Alerts') return n.type === 'alert' || n.type === 'result';
      if (activeTab === 'Reminders') return n.type === 'reminder';
      return true;
    });
  }, [liveNotifs, activeTab]);

  const isEmpty = filtered.length === 0;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.canGoBack() ? router.back() : router.replace(Routes.home as any)}
          style={styles.backBtn}
        >
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notifications</Text>
        <View style={{ width: 40 }} />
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
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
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
        {isEmpty ? (
          <View style={{ padding: 48,
            alignItems: 'center', gap: 16 }}>
            <Text style={{ fontSize: 48 }}>🔔</Text>
            <Text style={{
              fontFamily: FontFamily.semiBold,
              fontSize: FontSize.base,
              color: Colors.textPrimary,
              textAlign: 'center' }}>
              No notifications yet
            </Text>
            <Text style={{
              fontFamily: FontFamily.regular,
              fontSize: FontSize.sm,
              color: Colors.textMuted,
              textAlign: 'center',
              lineHeight: 20 }}>
              Alerts and reminders will
              appear here
            </Text>
          </View>
        ) : (
          filtered.map((notif) => (
            <TouchableOpacity
              key={notif.id}
              onPress={() => router.push(notif.route as any)}
              activeOpacity={0.85}
              style={[
                styles.notifCard,
                !notif.read && styles.notifUnread,
              ]}
            >
              <View style={[
                styles.notifIconBg,
                {
                  backgroundColor: 
                    notif.type === 'alert'
                      ? Colors.riskActNow
                      : notif.type === 'reminder'
                        ? Colors.primaryLight
                        : Colors.riskLow,
                },
              ]}>
                <Text style={styles.notifIcon}>{notif.icon}</Text>
              </View>
              <View style={styles.notifText}>
                <View style={styles.notifTitleRow}>
                  <Text style={styles.notifTitle}>{notif.title}</Text>
                  {!notif.read && (
                    <View style={styles.unreadDot} />
                  )}
                </View>
                <Text 
                  style={styles.notifMessage}
                  numberOfLines={2}>
                  {notif.message}
                </Text>
                <Text style={styles.notifTime}>{notif.time}</Text>
              </View>
            </TouchableOpacity>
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
    alignItems: 'center',
    paddingHorizontal: Spacing.base,
    paddingTop: Platform.OS === 'web' ? Spacing.lg : 52,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  backText: { fontSize: 24, color: Colors.primary },
  headerTitle: { flex: 1, textAlign: 'center', fontFamily: FontFamily.semiBold, fontSize: FontSize.md, color: Colors.textPrimary },
  tabs: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: Spacing.sm,
  },
  tab: {
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.pill,
    backgroundColor: Colors.background,
  },
  tabActive: { backgroundColor: Colors.primary },
  tabText: { fontFamily: FontFamily.medium, fontSize: FontSize.sm, color: Colors.textMuted },
  tabTextActive: { color: Colors.surface },
  scroll: { flex: 1 },
  content: { padding: Spacing.base, gap: Spacing.sm, paddingBottom: Spacing.xxxl },
  notifCard: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: Radius.card,
    padding: Spacing.base,
    gap: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  notifUnread: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  notifIconBg: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifIcon: { fontSize: 22 },
  notifText: { flex: 1, gap: 4 },
  notifTitleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  notifTitle: { fontFamily: FontFamily.semiBold, fontSize: FontSize.base, color: Colors.textPrimary, flex: 1 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.primary },
  notifMessage: { fontFamily: FontFamily.regular, fontSize: FontSize.sm, color: Colors.textMuted, lineHeight: 18 },
  notifTime: { fontFamily: FontFamily.regular, fontSize: FontSize.xs, color: Colors.textMuted },
});
