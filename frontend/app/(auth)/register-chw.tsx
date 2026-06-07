import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  Colors,
  FontFamily,
  FontSize,
  Spacing,
  Radius,
} from '@/constants/theme';
import {
  registerUser,
  loginUser,
  saveToken,
  saveRefreshToken,
} from '@/services/authService';
import { useAuthStore } from '@/store/authStore';
import { moderateScale, responsivePadding } from '@/constants/responsive';
import { ArrowLeft } from 'lucide-react-native';

export default function RegisterCHWScreen() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [fullName, setFullName] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [facilityName, setFacilityName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  const validate = useCallback((): boolean => {
    const e: Record<string, string> = {};
    if (!fullName.trim() || fullName.trim().length < 2)
      e.fullName = 'Please enter your full name';
    if (!employeeId.trim())
      e.employeeId = 'Please enter your employee ID';
    if (!facilityName.trim())
      e.facilityName = 'Please enter your facility name';
    if (phone.replace(/\D/g, '').length < 10)
      e.phone = 'Please enter a valid phone number';
    if (!password || password.length < 8)
      e.password = 'Password must be at least 8 characters';
    
    setErrors(e);
    return Object.keys(e).length === 0;
  }, [fullName, employeeId, facilityName, phone, password]);

  const handleCreate = useCallback(async () => {
    if (!validate()) return;
    setLoading(true);
    setSubmitError('');
    try {
      await registerUser({
        phone: `+234${phone}`,
        password,
        role: 'chw',
        full_name: fullName.trim(),
      });

      const loginResult = await loginUser(
        `+234${phone}`,
        password
      );

      saveToken(loginResult.access_token);
      saveRefreshToken(loginResult.refresh_token);

      await setAuth(loginResult.access_token, {
        id: loginResult.user_id,
        fullName: fullName.trim(),
        phoneNumber: `+234${phone}`,
        role: 'chw',
        employeeId: employeeId.trim(),
        facilityName: facilityName.trim(),
      });

      router.replace('/(chw)');
    } catch (error: any) {
      setSubmitError(
        error?.response?.data?.detail ?? error?.message ??
        'Registration failed. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, [validate, fullName, phone, password,
      employeeId, facilityName, setAuth, router]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.replace('/role-select')}
          style={styles.backBtn}
        >
          <ArrowLeft size={24} color={Colors.secondary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Health Worker Registration</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.heading}>Create your account</Text>
        <Text style={styles.sub}>Fill in your professional details to get started</Text>

        <View style={styles.formSection}>
          <Input
            label="Full Name"
            placeholder="e.g. Fatima Ibrahim"
            value={fullName}
            onChangeText={setFullName}
            error={errors.fullName}
          />

          <Input
            label="Employee / License ID"
            placeholder="e.g. CHW-2024-001"
            value={employeeId}
            onChangeText={setEmployeeId}
            hint="As shown on your staff ID card"
            error={errors.employeeId}
          />

          <Input
            label="Facility / Clinic Name"
            placeholder="e.g. Katsina General Hospital"
            value={facilityName}
            onChangeText={setFacilityName}
            error={errors.facilityName}
          />

          <Text style={styles.inputLabel}>Phone Number</Text>
          <View style={[styles.phoneRow, errors.phone ? styles.phoneRowError : null]}>
            <View style={styles.countryCode}>
              <Text style={styles.countryFlag}>🇳🇬</Text>
              <Text style={styles.countryCodeText}>+234</Text>
            </View>
            <TextInput
              style={styles.phoneInput}
              value={phone}
              onChangeText={setPhone}
              placeholder="800 000 0000"
              placeholderTextColor={Colors.textMuted}
              keyboardType="phone-pad"
              maxLength={11}
            />
          </View>
          {errors.phone && <Text style={styles.errorText}>{errors.phone}</Text>}

          <Input
            label="Password"
            placeholder="Min. 8 characters"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            error={errors.password}
          />
        </View>

        <View style={styles.notice}>
          <Text style={styles.noticeText}>
            🔒 Your credentials will be verified against
            your facility's records before your account
            is activated.
          </Text>
        </View>

        {submitError ? (
          <Text style={styles.submitError}>
            {submitError}
          </Text>
        ) : null}

        <Button
          label="Create Account"
          onPress={handleCreate}
          loading={loading}
          fullWidth
          size="lg"
          style={styles.createBtn}
        />
        
        <TouchableOpacity
          onPress={() => router.replace('/login')}
          style={styles.loginLink}
        >
          <Text style={styles.loginText}>Already have an account? Log In</Text>
        </TouchableOpacity>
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
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  backText: { fontSize: 24, color: Colors.secondary },
  headerTitle: { flex: 1, textAlign: 'center', fontFamily: FontFamily.semiBold, fontSize: FontSize.md, color: Colors.textPrimary },
  scroll: { flex: 1 },
  content: { paddingHorizontal: responsivePadding, paddingTop: moderateScale(Spacing.xl), paddingBottom: moderateScale(Spacing.xxxl), flexGrow: 1 },
  heading: { fontFamily: FontFamily.bold, fontSize: moderateScale(FontSize.xl), color: Colors.textPrimary, marginBottom: moderateScale(Spacing.xs) },
  sub: { fontFamily: FontFamily.regular, fontSize: moderateScale(16), color: Colors.textMuted, lineHeight: 22, marginBottom: moderateScale(Spacing.lg) },
  formSection: { gap: Spacing.md },
  inputLabel: { fontFamily: FontFamily.medium, fontSize: moderateScale(FontSize.sm), color: Colors.textPrimary, marginBottom: moderateScale(Spacing.xs) },
  phoneRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.input, backgroundColor: Colors.surface, overflow: 'hidden', minHeight: 50, marginBottom: moderateScale(Spacing.xs) },
  phoneRowError: { borderColor: Colors.danger },
  countryCode: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.md, gap: Spacing.xs, borderRightWidth: 1, borderRightColor: Colors.border, height: '100%' },
  countryFlag: { fontSize: 18 },
  countryCodeText: { fontFamily: FontFamily.semiBold, fontSize: FontSize.sm, color: Colors.textPrimary },
  phoneInput: { flex: 1, paddingHorizontal: Spacing.base, fontFamily: FontFamily.regular, fontSize: FontSize.base, color: Colors.textPrimary, height: 50 },
  errorText: { fontFamily: FontFamily.regular, fontSize: FontSize.xs, color: Colors.danger, marginTop: 2, marginBottom: moderateScale(Spacing.xs) },
  notice: { backgroundColor: Colors.secondaryLight, borderRadius: Radius.card, padding: Spacing.base, marginTop: Spacing.sm, marginBottom: Spacing.md },
  noticeText: { fontFamily: FontFamily.regular, fontSize: moderateScale(14), color: Colors.secondary, lineHeight: 20 },
  createBtn: { marginTop: Spacing.md },
  loginLink: { alignItems: 'center', paddingVertical: Spacing.md },
  loginText: { fontFamily: FontFamily.medium, fontSize: FontSize.sm, color: Colors.secondary },
  submitError: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
    color: Colors.danger,
    textAlign: 'center',
    marginTop: Spacing.sm,
  },
});
