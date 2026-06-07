// app/(chw)/profile.tsx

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
import { useAuthStore } from '@/store/authStore';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { 
  Building2, 
  MapPin, 
  Phone, 
  Mail, 
  Bell, 
  ShieldCheck, 
  ChevronRight,
  LogOut,
} from 'lucide-react-native';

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
      <Icon size={18} color={Colors.primary} style={styles.settingIcon} />
      <Text style={styles.settingLabel}>{label}</Text>
    </View>
    <View style={styles.settingRight}>
      {value && <Text style={styles.settingValue}>{value}</Text>}
      {showArrow && onPress && <ChevronRight size={18} color={Colors.textMuted} />}
    </View>
  </TouchableOpacity>
));

export default function CHWProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuthStore();

  const handleLogout = useCallback(() => {
    logout();
    router.replace('/(auth)/login');
  }, [logout, router]);

  const handleEditProfile = useCallback(() => {
    // Navigate to edit profile when implemented
  }, []);

  return (
    <View style={styles.container}>
      <Animated.View entering={FadeInUp.springify()} style={styles.header}>
        <Text style={styles.headerTitle}>CHW Profile</Text>
      </Animated.View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.avatarSection}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {user?.fullName?.charAt(0).toUpperCase() || 'N'}
            </Text>
          </View>
          <Text style={styles.userName}>{user?.fullName || 'Nurse Amina'}</Text>
          <Text style={styles.userSub}>CHW ID: #{(user as any)?.employeeId || '8829'}</Text>
          <Button 
            label="Edit Profile" 
            onPress={handleEditProfile} 
            variant="outline" 
            size="sm" 
            style={styles.editBtn}
          />
        </View>

        <Card style={styles.section} variant="elevated">
          <Text style={styles.sectionTitle}>Facility Information</Text>
          <SettingRow icon={Building2} label="Primary Facility" value={(user as any)?.facilityName || 'Main General Hospital'} />
          <View style={styles.divider} />
          <SettingRow icon={MapPin} label="Ward / Community" value={(user as any)?.coverageArea || 'Unassigned'} />
        </Card>

        <Card style={styles.section} variant="elevated">
          <Text style={styles.sectionTitle}>Account Details</Text>
          <SettingRow icon={Phone} label="Phone Number" value={user?.phoneNumber || '+234 800 000 0000'} />
          <View style={styles.divider} />
          <SettingRow icon={Mail} label="Email Address" value={(user as any)?.email || 'Not provided'} />
        </Card>

        <Card style={styles.section} variant="elevated">
          <Text style={styles.sectionTitle}>App Settings</Text>
          <SettingRow icon={Bell} label="Notification Alerts" value="Enabled" onPress={() => {}} />
          <View style={styles.divider} />
          <SettingRow icon={ShieldCheck} label="Security & Privacy" showArrow onPress={() => {}} />
        </Card>

        <Button
          label="Logout"
          onPress={handleLogout}
          variant="danger"
          size="lg"
          fullWidth
          style={styles.logoutBtn}
          icon={<LogOut size={20} color={Colors.surface} />}
        />

        <Text style={styles.versionText}>Omnatal for Workers v1.0.0 (Beta)</Text>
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
  avatarSection: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    gap: Spacing.xs,
  },
  avatar: {
    width: 90,
    height: 90,
    borderRadius: Radius.xl,
    backgroundColor: Colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.lg,
  },
  avatarText: { fontFamily: FontFamily.bold, fontSize: 32, color: Colors.surface },
  userName: { fontFamily: FontFamily.bold, fontSize: FontSize.xl, color: Colors.textPrimary, marginTop: Spacing.sm },
  userSub: { fontFamily: FontFamily.regular, fontSize: FontSize.sm, color: Colors.textMuted },
  editBtn: { marginTop: Spacing.sm, minWidth: 120 },
  section: { gap: Spacing.xs },
  sectionTitle: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: Spacing.xs,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
  },
  settingLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  settingIcon: { fontSize: 20, width: 28 },
  settingLabel: { fontFamily: FontFamily.medium, fontSize: FontSize.base, color: Colors.textPrimary },
  settingRight: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  settingValue: { fontFamily: FontFamily.regular, fontSize: FontSize.sm, color: Colors.textMuted },
  settingArrow: { fontSize: 20, color: Colors.textMuted },
  divider: { height: 1, backgroundColor: Colors.border },
  logoutBtn: { marginTop: Spacing.lg },
  versionText: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: Spacing.xl,
    marginBottom: Spacing.md,
  },
});
