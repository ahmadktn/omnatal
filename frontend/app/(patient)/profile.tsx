// app/(patient)/profile.tsx

import React, { memo, useCallback } from 'react';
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
import { Button } from '@/components/ui/Button';
import {
  Colors,
  FontFamily,
  FontSize,
  Spacing,
  Radius,
  Shadow,
} from '@/constants/theme';
import { Routes } from '@/constants/routes';
import { useAuthStore } from '@/store/authStore';
import Animated, { FadeInUp, FadeInDown } from 'react-native-reanimated';
import { 
  User, 
  Phone, 
  Heart, 
  Bell, 
  Moon, 
  ShieldCheck, 
  HelpCircle, 
  FileText, 
  Bug, 
  LogOut,
  ChevronRight,
  Settings,
} from 'lucide-react-native';
import { BottomTabBar } from '@/components/ui/BottomTabBar';

const SettingRow = memo(({
  icon: Icon, label, value, onPress, showArrow = true,
}: {
  icon: any;
  label: string;
  value?: string;
  onPress?: () => void;
  showArrow?: boolean;
}) => (
  <TouchableOpacity
    onPress={onPress}
    activeOpacity={onPress ? 0.7 : 1}
    style={styles.settingRow}
  >
    <View style={styles.settingLeft}>
      <Icon size={20} color={Colors.primary} style={styles.settingIcon} />
      <Text style={styles.settingLabel}>{label}</Text>
    </View>
    <View style={styles.settingRight}>
      {value && <Text style={styles.settingValue}>{value}</Text>}
      {showArrow && onPress && <ChevronRight size={18} color={Colors.textMuted} />}
    </View>
  </TouchableOpacity>
));

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuthStore();

  const firstName = user?.fullName?.split(' ')[0] ?? 'Amina';
  const weeksPregnant = (user as any)?.weeksPregnant ?? 20;

  const handleLogout = useCallback(() => {
    logout();
    router.replace(Routes.login as any);
  }, [logout, router]);

  const goToEdit = useCallback(() => {
    router.push(Routes.editProfile as any);
  }, [router]);

  return (
    <View style={styles.container}>
      <Animated.View entering={FadeInUp.springify()} style={styles.header}>
        <Text style={styles.headerTitle}>My Profile</Text>
        <TouchableOpacity onPress={goToEdit} style={styles.headerBtn}>
          <Settings size={22} color={Colors.primary} />
        </TouchableOpacity>
      </Animated.View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.delay(200).springify()} style={styles.avatarSection}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {firstName.charAt(0).toUpperCase()}
            </Text>
          </View>
          <Text style={styles.userName}>{user?.fullName ?? 'Amina Yusuf'}</Text>
          <View style={styles.badge}>
            <Heart size={12} color={Colors.surface} fill={Colors.surface} />
            <Text style={styles.badgeText}>Week {weeksPregnant}</Text>
          </View>
        </Animated.View>

        <Card style={styles.section} delay={300}>
          <Text style={styles.sectionTitle}>Personal Info</Text>
          <SettingRow icon={User} label="Full Name" value={user?.fullName ?? 'Amina Yusuf'} onPress={goToEdit} />
          <View style={styles.divider} />
          <SettingRow icon={Phone} label="Phone" value={user?.phoneNumber ?? '+234 800 000 0000'} onPress={goToEdit} />
        </Card>

        <Card style={styles.section} delay={400}>
          <Text style={styles.sectionTitle}>App Settings</Text>
          <SettingRow icon={Bell} label="Notifications" value="On" onPress={() => {}} />
          <View style={styles.divider} />
          <SettingRow icon={Moon} label="Appearance" value="Light" onPress={() => {}} />
          <View style={styles.divider} />
          <SettingRow icon={ShieldCheck} label="Privacy & Security" onPress={() => {}} />
        </Card>

        <Card style={styles.section} delay={500}>
          <Text style={styles.sectionTitle}>Support</Text>
          <SettingRow icon={HelpCircle} label="Help Center" onPress={() => {}} />
          <View style={styles.divider} />
          <SettingRow icon={FileText} label="Terms of Service" onPress={() => {}} />
          <View style={styles.divider} />
          <SettingRow icon={Bug} label="Report a Bug" onPress={() => {}} />
        </Card>

        <Button
          label="Log Out"
          onPress={handleLogout}
          variant="outline"
          fullWidth
          style={styles.logoutBtn}
          icon={<LogOut size={18} color={Colors.primary} />}
        />

        <View style={styles.footer}>
          <Text style={styles.versionText}>Omnatal v1.0.0 (BETA)</Text>
          <Text style={styles.footerNote}>Proudly built for mothers worldwide</Text>
        </View>
      </ScrollView>

      <BottomTabBar active="profile" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.base,
    paddingTop: Platform.OS === 'web' ? Spacing.lg : 52,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    ...Shadow.sm,
    zIndex: 10,
  },
  headerTitle: { fontFamily: FontFamily.bold, fontSize: FontSize.xl, color: Colors.textPrimary },
  headerBtn: { padding: Spacing.xs },
  scroll: { flex: 1 },
  content: { padding: Spacing.base, gap: Spacing.md, paddingBottom: Spacing.xl },
  avatarSection: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    gap: Spacing.xs,
  },
  avatar: {
    width: 90,
    height: 90,
    borderRadius: Radius.xl,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.lg,
  },
  avatarText: { fontFamily: FontFamily.bold, fontSize: 36, color: Colors.surface },
  userName: { fontFamily: FontFamily.bold, fontSize: FontSize.xl, color: Colors.textPrimary, marginTop: Spacing.sm },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: Radius.pill,
    gap: 4,
    marginTop: 4,
  },
  badgeText: { fontFamily: FontFamily.bold, fontSize: 10, color: Colors.surface, textTransform: 'uppercase' },
  section: { gap: Spacing.xs },
  sectionTitle: {
    fontFamily: FontFamily.bold,
    fontSize: 10,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: Spacing.xs,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
  },
  settingLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  settingIcon: { width: 24 },
  settingLabel: { fontFamily: FontFamily.medium, fontSize: FontSize.base, color: Colors.textPrimary },
  settingRight: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  settingValue: { fontFamily: FontFamily.medium, fontSize: FontSize.sm, color: Colors.primary },
  divider: { height: 1, backgroundColor: Colors.border },
  logoutBtn: { marginTop: Spacing.lg },
  footer: { alignItems: 'center', marginTop: Spacing.xl, gap: 4 },
  versionText: { fontFamily: FontFamily.bold, fontSize: 10, color: Colors.textMuted, textTransform: 'uppercase', letterSpacing: 1 },
  footerNote: { fontFamily: FontFamily.regular, fontSize: 12, color: Colors.textMuted },
});
