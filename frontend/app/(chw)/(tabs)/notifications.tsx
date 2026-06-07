// app/(chw)/notifications.tsx

import React, { memo, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Card } from '@/components/ui/Card';
import { Colors, FontFamily, FontSize, Spacing, Radius, Shadow } from '@/constants/theme';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { chwService } from '@/services/chwService';

const formatTime = (dateStr: string) => {
  if (!dateStr) return 'Never checked in';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return 'Never checked in';
  const now = new Date();
  const diffInMs = now.getTime() - date.getTime();
  const diffInMins = Math.floor(diffInMs / (1000 * 60));
  
  if (diffInMins < 1) return 'Just now';
  if (diffInMins < 60) return `${diffInMins} mins ago`;
  
  const diffInHours = Math.floor(diffInMins / 60);
  if (diffInHours < 24) return `${diffInHours} hours ago`;
  
  return date.toLocaleDateString();
};


const NotificationCard = memo(({ notification, index }: { notification: any, index: number }) => {
  const typeStyle =
    notification.type === 'alert' ? styles.type_alert :
    notification.type === 'reminder' ? styles.type_reminder :
    styles.type_info;

  return (
    <Card
      style={styles.notifCard}
      variant="elevated"
      animated
      delay={index * 100}
    >
      <View style={styles.notifHeader}>
        <View style={[styles.typeBadge, typeStyle]}>
          <Text style={styles.typeText}>{notification.type.toUpperCase()}</Text>
        </View>
        <Text style={styles.timeText}>
          {formatTime(notification.time || notification.created_at || '')}
        </Text>
      </View>
      <Text style={styles.notifTitle}>{notification.title}</Text>
      <Text style={styles.notifMessage}>
        <Text style={{ fontFamily: FontFamily.bold }}>{notification.patient_name}: </Text>
        {notification.message}
      </Text>
    </Card>
  );
});

export default function CHWNotificationsScreen() {
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAlerts = async () => {
      try {
        const data = await chwService.getCHWAlerts();
        setAlerts(data);
      } catch (e) {
        console.error('Error fetching alerts:', e);
      } finally {
        setLoading(false);
      }
    };
    fetchAlerts();
  }, []);

  return (
    <View style={styles.container}>
      <Animated.View entering={FadeInUp.springify()} style={styles.header}>
        <Text style={styles.headerTitle}>Alerts & Notifications</Text>
      </Animated.View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {alerts.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>No alerts at this time.</Text>
            </View>
          ) : (
            alerts.map((notif, index) => (
              <NotificationCard key={notif.id} notification={notif} index={index} />
            ))
          )}
        </ScrollView>
      )}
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
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 100 },
  emptyText: { fontFamily: FontFamily.regular, fontSize: FontSize.base, color: Colors.textMuted },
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
