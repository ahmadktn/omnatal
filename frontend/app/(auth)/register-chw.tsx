import React, { useState, useCallback, useRef } from 'react';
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
  Shadow,
} from '@/constants/theme';
import { useAuthStore } from '@/store/authStore';

const OTP_LENGTH = 6;

export default function RegisterCHWScreen() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [mode, setMode] = useState<'register' | 'login'>('register');

  const [fullName, setFullName] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [facilityName, setFacilityName] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [showOTP, setShowOTP] = useState(false);
  const [otp, setOtp] = useState<string[]>(
    Array(OTP_LENGTH).fill('')
  );
  const otpRefs = useRef<(TextInput | null)[]>([]);

  const validate = useCallback((): boolean => {
    const e: Record<string, string> = {};
    if (mode === 'register') {
        if (!fullName.trim() || fullName.trim().length < 2)
        e.fullName = 'Please enter your full name';
        if (!employeeId.trim())
        e.employeeId = 'Please enter your employee ID';
        if (!facilityName.trim())
        e.facilityName = 'Please enter your facility name';
    }
    if (!phoneVerified)
      e.phone = 'Please verify your phone number';
    setErrors(e);
    return Object.keys(e).length === 0;
  }, [mode, fullName, employeeId, facilityName, phoneVerified]);

  const handleSendOTP = useCallback(() => {
    if (phone.replace(/\D/g, '').length < 10) {
      setErrors(e => ({
        ...e, phone: 'Enter a valid phone number first',
      }));
      return;
    }
    setShowOTP(true);
    setOtp(Array(OTP_LENGTH).fill(''));
  }, [phone]);

  const handleOTPChange = useCallback((val: string, index: number) => {
    const digit = val.replace(/\D/g, '').slice(-1);
    const newOtp = [...otp];
    newOtp[index] = digit;
    setOtp(newOtp);
    if (digit && index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus();
    }
    if (newOtp.every(d => d !== '')) {
      setPhoneVerified(true);
      setShowOTP(false);
      setErrors(e => ({ ...e, phone: '' }));
    }
  }, [otp]);

  const handleOTPKey = useCallback((key: string, index: number) => {
    if (key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  }, [otp]);

  const handleAuth = useCallback(async () => {
    if (!validate()) return;
    setLoading(true);
    setTimeout(() => {
      setAuth('mock_token_chw', {
        id: 'chw_001',
        fullName: fullName.trim() || 'Nurse Fatima',
        phoneNumber: `+234${phone}`,
        role: 'chw',
        employeeId: employeeId.trim() || 'CHW-001',
        facilityName: facilityName.trim() || 'Katsina General Hospital',
      });
      router.replace('/(chw)/chw-home');
    }, 1000);
  }, [validate, fullName, phone, employeeId, facilityName, mode]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.replace('/(auth)/role-select')}
          style={styles.backBtn}
        >
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {mode === 'register' ? 'Health Worker Registration' : 'Health Worker Login'}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.heading}>
          {mode === 'register' ? 'Create your account' : 'Welcome back'}
        </Text>
        <Text style={styles.sub}>
          {mode === 'register' ? 'Fill in your professional details to get started' : 'Enter your phone number to continue'}
        </Text>

        {mode === 'register' && (
            <>
                <Input
                label="Full Name"
                placeholder="e.g. Fatima Ibrahim"
                value={fullName}
                onChangeText={t => {
                    setFullName(t);
                    if (errors.fullName)
                    setErrors(e => ({ ...e, fullName: '' }));
                }}
                error={errors.fullName}
                />

                <Input
                label="Employee / License ID"
                placeholder="e.g. CHW-2024-001"
                value={employeeId}
                onChangeText={t => {
                    setEmployeeId(t);
                    if (errors.employeeId)
                    setErrors(e => ({ ...e, employeeId: '' }));
                }}
                hint="As shown on your staff ID card"
                error={errors.employeeId}
                />

                <Input
                label="Facility / Clinic Name"
                placeholder="e.g. Katsina General Hospital"
                value={facilityName}
                onChangeText={t => {
                    setFacilityName(t);
                    if (errors.facilityName)
                    setErrors(e => ({ ...e, facilityName: '' }));
                }}
                error={errors.facilityName}
                />
            </>
        )}

        {/* Phone + OTP */}
        <Text style={styles.inputLabel}>Phone Number</Text>
        <View style={[
          styles.phoneRow,
          errors.phone ? styles.phoneRowError : null,
          phoneVerified ? styles.phoneRowVerified : null,
        ]}>
          <View style={styles.countryCode}>
            <Text style={styles.countryFlag}>🇳🇬</Text>
            <Text style={styles.countryCodeText}>+234</Text>
          </View>
          <TextInput
            style={styles.phoneInput}
            value={phone}
            onChangeText={t => {
              setPhone(t);
              setPhoneVerified(false);
              setShowOTP(false);
              if (errors.phone)
                setErrors(e => ({ ...e, phone: '' }));
            }}
            placeholder="800 000 0000"
            placeholderTextColor={Colors.textMuted}
            keyboardType="phone-pad"
            maxLength={11}
            editable={!phoneVerified}
          />
          {phoneVerified ? (
            <Text style={styles.verifiedCheck}>✓</Text>
          ) : (
            <TouchableOpacity
              onPress={handleSendOTP}
              style={styles.verifyBtn}
              activeOpacity={0.8}
            >
              <Text style={styles.verifyBtnText}>Verify</Text>
            </TouchableOpacity>
          )}
        </View>
        {errors.phone ? (
          <Text style={styles.errorText}>{errors.phone}</Text>
        ) : null}

        {showOTP && (
          <View style={styles.otpSection}>
            <Text style={styles.otpHint}>
              Enter the 6-digit code sent to your number
            </Text>
            <View style={styles.otpRow}>
              {Array(OTP_LENGTH).fill(0).map((_, i) => (
                <TextInput
                  key={i}
                  ref={ref => { otpRefs.current[i] = ref; }}
                  style={[
                    styles.otpBox,
                    otp[i] ? styles.otpBoxFilled : null,
                  ]}
                  value={otp[i]}
                  onChangeText={v => handleOTPChange(v, i)}
                  onKeyPress={({ nativeEvent }) =>
                    handleOTPKey(nativeEvent.key, i)
                  }
                  keyboardType="numeric"
                  maxLength={1}
                  textAlign="center"
                  selectTextOnFocus
                />
              ))}
            </View>
            <Text style={styles.otpNote}>
              Any 6 digits accepted in demo mode
            </Text>
          </View>
        )}

        {/* Info Notice */}
        {mode === 'register' && (
            <View style={styles.notice}>
            <Text style={styles.noticeText}>
                🔒 Your credentials will be verified against
                your facility's records before your account
                is activated.
            </Text>
            </View>
        )}

        <Button
          label={mode === 'register' ? "Create Account" : "Log In"}
          onPress={handleAuth}
          loading={loading}
          fullWidth
          size="lg"
          style={styles.createBtn}
        />
        <TouchableOpacity
          onPress={() => setMode(m => m === 'register' ? 'login' : 'register')}
          style={styles.loginLink}
        >
          <Text style={styles.loginText}>
            {mode === 'register' ? "Already have an account? Log In" : "Need to register? Sign Up"}
          </Text>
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
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: { fontSize: 24, color: Colors.secondary },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
  },
  scroll: { flex: 1 },
  content: {
    padding: Spacing.xl,
    paddingBottom: Spacing.xxxl,
    gap: Spacing.sm,
  },
  heading: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.xl,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
  },
  sub: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.base,
    color: Colors.textMuted,
    lineHeight: 22,
    marginBottom: Spacing.lg,
  },
  inputLabel: {
    fontFamily: FontFamily.medium,
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.input,
    backgroundColor: Colors.surface,
    overflow: 'hidden',
    minHeight: 50,
    marginBottom: Spacing.xs,
  },
  phoneRowError: { borderColor: Colors.danger },
  phoneRowVerified: { borderColor: Colors.success },
  countryCode: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    gap: Spacing.xs,
    borderRightWidth: 1,
    borderRightColor: Colors.border,
    height: '100%',
  },
  countryFlag: { fontSize: 18 },
  countryCodeText: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
  },
  phoneInput: {
    flex: 1,
    paddingHorizontal: Spacing.base,
    fontFamily: FontFamily.regular,
    fontSize: FontSize.base,
    color: Colors.textPrimary,
    height: 50,
  },
  verifyBtn: {
    marginRight: Spacing.sm,
    backgroundColor: Colors.secondaryLight,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.pill,
  },
  verifyBtnText: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.sm,
    color: Colors.secondary,
  },
  verifiedCheck: {
    marginRight: Spacing.md,
    fontSize: 20,
    color: Colors.success,
    fontFamily: FontFamily.bold,
  },
  errorText: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.xs,
    color: Colors.danger,
    marginTop: 2,
    marginBottom: Spacing.xs,
  },
  otpSection: {
    backgroundColor: Colors.secondaryLight,
    borderRadius: Radius.card,
    padding: Spacing.base,
    gap: Spacing.md,
    marginBottom: Spacing.sm,
  },
  otpHint: {
    fontFamily: FontFamily.medium,
    fontSize: FontSize.sm,
    color: Colors.secondary,
    textAlign: 'center',
  },
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.xs,
  },
  otpBox: {
    flex: 1,
    height: 52,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.input,
    backgroundColor: Colors.surface,
    fontFamily: FontFamily.bold,
    fontSize: FontSize.xl,
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  otpBoxFilled: {
    borderColor: Colors.secondary,
    backgroundColor: Colors.surface,
  },
  otpNote: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  notice: {
    backgroundColor: Colors.secondaryLight,
    borderRadius: Radius.card,
    padding: Spacing.base,
    marginTop: Spacing.sm,
  },
  noticeText: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
    color: Colors.secondary,
    lineHeight: 20,
  },
  createBtn: {
    marginTop: Spacing.md,
  },
  loginLink: {
    alignItems: 'center',
    paddingVertical: Spacing.md,
  },
  loginText: {
    fontFamily: FontFamily.medium,
    fontSize: FontSize.sm,
    color: Colors.secondary,
  },
});
