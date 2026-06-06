// app/(chw)/notifications.tsx

import React, { memo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Platform,
} from 'react-native';
import { Card } from '@/components/ui/Card';
import { Colors, FontFamily, FontSize, Spacing, Radius, Shadow } from '@/constants/theme';
import Animated, { FadeInUp, FadeInRight } from 'react-native-reanimated';

const NOTIFICATIONS = [
  { id: '1', type: 'alert', title: 'Critical BP Alert', message: 'Amina Yusuf reported a BP of 165/105. Please follow up immediately.', time: '10 mins ago' },
  { id: '2', type: 'reminder', title: 'Scheduled Visit', message: 'Hauwa Musa is due for her 24-week clinical check-up tomorrow.', time: '2 hours ago' },
  { id: '3', type: 'info', title: 'System Update', message: 'New clinical guidelines for anemia scanning are now available.', time: '5 hours ago' },
  { id: '4', type: 'alert', title: 'Check-in Missed', message: 'Fatima Bello has missed her daily check-in for 2 consecutive days.', time: 'Yesterday' },
];

const NotificationCard = memo(({ notification, index }: { notification: typeof NOTIFICATIONS[0], index: number }) => (
  <Card 
    style={styles.notifCard} 
    variant="elevated" 
    animated 
    delay={index * 100}
  >
    <View style={styles.notifHeader}>
      <View style={[styles.typeBadge, styles[`type_${notification.type}`]]}>
        <Text style={styles.typeText}>{notification.type.toUpperCase()}</Text>
      </View>
      <Text style={styles.timeText}>{notification.time}</Text>
    </View>
    <Text style={styles.notifTitle}>{notification.title}</Text>
    <Text style={styles.notifMessage}>{notification.message}</Text>
  </Card>
));

export default function CHWNotificationsScreen() {
  return (
    <View style={styles.container}>
      <Animated.View entering={FadeInUp.springify()} style={styles.header}>
        <Text style={styles.headerTitle}>Alerts & Notifications</Text>
      </Animated.View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {NOTIFICATIONS.map((notif, index) => (
          <NotificationCard key={notif.id} notification={notif} index={index} />
        ))}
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
    ...Shadow.sm,
  },
  headerTitle: { fontFamily: FontFamily.bold, fontSize: FontSize.xl, color: Colors.textPrimary },
  scroll: { flex: 1 },
  content: { padding: Spacing.base, gap: Spacing.md, paddingBottom: Spacing.xl },
  notifCard: { gap: Spacing.sm },
  notifHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  typeBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: Radius.sm },
  type_alert: { backgroundColor: Colors.riskActNow },
  type_reminder: { backgroundColor: Colors.riskWatch },
  type_info: { backgroundColor: Colors.secondaryLight },
  typeText: { fontFamily: FontFamily.bold, fontSize: 10, color: Colors.textPrimary },
  timeText: { fontFamily: FontFamily.regular, fontSize: 12, color: Colors.textMuted },
  notifTitle: { fontFamily: FontFamily.bold, fontSize: FontSize.base, color: Colors.textPrimary },
  notifMessage: { fontFamily: FontFamily.regular, fontSize: FontSize.sm, color: Colors.textSecondary, lineHeight: 20 },
});
