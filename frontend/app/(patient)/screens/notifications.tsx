// app/(patient)/screens/notifications.tsx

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
import {
  Colors,
  FontFamily,
  FontSize,
  Spacing,
  Radius,
} from '@/constants/theme';
import { Routes } from '@/constants/routes';

const NOTIFICATIONS = [
  { id: '1', type: 'alert', icon: '⚠️', title: 'Risk Level Updated', message: 'Your risk level changed to WATCH. Check your risk detail for advice.', time: '2 hours ago', read: false, route: Routes.riskDetail },
  { id: '2', type: 'reminder', icon: '⏰', title: 'Daily Check-in Due', message: "It's time for your daily check-in with Amara.", time: '3 hours ago', read: false, route: Routes.checkIn },
  { id: '3', type: 'result', icon: '💓', title: 'BP Scan Result Ready', message: 'Your latest BP reading is 128/82 mmHg. Tap to view details.', time: 'Today, 9:14 AM', read: true, route: Routes.bpScan },
  { id: '4', type: 'reminder', icon: '🏥', title: 'ANC Visit Reminder', message: 'Your next ANC visit is on Friday, 13 June. Prepare your Health Card.', time: 'Yesterday', read: true, route: Routes.healthCard },
  { id: '5', type: 'result', icon: '👁', title: 'Anemia Scan Result', message: 'Your anemia scan shows Normal results. No action needed.', time: '2 days ago', read: true, route: Routes.anemiaScan },
];

const TABS = ['All', 'Alerts', 'Reminders'];

export default function NotificationsScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('All');

  const filtered = NOTIFICATIONS.filter(n => {
    if (activeTab === 'All') return true;
    if (activeTab === 'Alerts') return n.type === 'alert' || n.type === 'result';
    if (activeTab === 'Reminders') return n.type === 'reminder';
    return true;
  });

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
        {filtered.map((notif) => (
          <TouchableOpacity
            key={notif.id}
            onPress={() => router.push(notif.route as any)}
            activeOpacity={0.85}
            style={[styles.notifCard, !notif.read && styles.notifUnread]}
          >
            <View style={[
              styles.notifIconBg,
              {
                backgroundColor: notif.type === 'alert'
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
                {!notif.read && <View style={styles.unreadDot} />}
              </View>
              <Text style={styles.notifMessage} numberOfLines={2}>
                {notif.message}
              </Text>
              <Text style={styles.notifTime}>{notif.time}</Text>
            </View>
          </TouchableOpacity>
        ))}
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