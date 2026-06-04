import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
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

type LoginStep = 'phone' | 'otp';

const OTP_LENGTH = 6;

export default function LoginScreen() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [step, setStep] = useState<LoginStep>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [loading, setLoading] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(30);
  const [canResend, setCanResend] = useState(false);
  const otpRefs = useRef<(TextInput | null)[]>([]);

  const phoneValid = phone.replace(/\D/g, '').length >= 10;
  const otpComplete = otp.every(d => d !== '');

  const startResendTimer = useCallback(() => {
    setResendSeconds(30);
    setCanResend(false);
    const interval = setInterval(() => {
      setResendSeconds(s => {
        if (s <= 1) {
          clearInterval(interval);
          setCanResend(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
  }, []);

  const handleSendOTP = useCallback(() => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setStep('otp');
      startResendTimer();
    }, 1000);
  }, [startResendTimer]);

  const handleOTPChange = useCallback((val: string, index: number) => {
    const digit = val.replace(/\D/g, '').slice(-1);
    const newOtp = [...otp];
    newOtp[index] = digit;
    setOtp(newOtp);
    if (digit && index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus();
    }
  }, [otp]);

  const handleOTPKeyPress = useCallback((key: string, index: number) => {
    if (key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  }, [otp]);

  const handleVerify = useCallback(() => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      const lastDigit = parseInt(phone.slice(-1));
      const isEven = lastDigit % 2 === 0;
      if (isEven) {
        setAuth('mock_token_chw_login', {
          id: 'chw_login_001',
          fullName: 'Nurse Fatima',
          phoneNumber: `+234${phone}`,
          role: 'chw',
          employeeId: 'CHW-001',
          facilityName: 'Katsina General Hospital',
        });
        router.replace('/(chw)/chw-home');
      } else {
        setAuth('mock_token_patient_login', {
          id: 'patient_login_001',
          fullName: 'Amina Yusuf',
          phoneNumber: `+234${phone}`,
          role: 'patient',
          age: 28,
          weeksPregnant: 20,
          previousPregnancies: 0,
          previousDeliveries: 0,
          hadHeavyBleeding: false,
          hadHighBP: false,
          checkInPreference: 'voice',
          emergencyContact: {
            name: 'Musa Yusuf',
            phoneNumber: '+2348000000000',
            relationship: 'Husband',
          },
        });
        router.replace('/(patient)/home');
      }
    }, 1000);
  }, [phone, setAuth, router]);

  const handleResend = useCallback(() => {
    if (!canResend) return;
    setOtp(Array(OTP_LENGTH).fill(''));
    startResendTimer();
  }, [canResend, startResendTimer]);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <TouchableOpacity
        onPress={() => {
          if (step === 'otp') {
            setStep('phone');
            setOtp(Array(OTP_LENGTH).fill(''));
          } else {
            router.replace('/(auth)/role-select');
          }
        }}
        style={styles.backBtn}
        activeOpacity={0.7}
      >
        <Text style={styles.backText}>←</Text>
      </TouchableOpacity>

      <Text style={styles.heading}>
        {step === 'phone' ? 'Welcome back' : 'Enter your code'}
      </Text>

      {step === 'phone' && (
        <Text style={styles.sub}>
          Enter your phone number to continue
        </Text>
      )}

      {step === 'otp' && (
        <Text style={styles.sub}>
          We sent a 6-digit code to{'\n'}
          <Text style={styles.phoneDisplay}>+234 {phone}</Text>
        </Text>
      )}

      {step === 'phone' && (
        <View style={styles.phoneRow}>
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
      )}

      {step === 'otp' && (
        <View style={styles.otpContainer}>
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
                onChangeText={val => handleOTPChange(val, i)}
                onKeyPress={({ nativeEvent }) =>
                  handleOTPKeyPress(nativeEvent.key, i)
                }
                keyboardType="numeric"
                maxLength={1}
                textAlign="center"
                selectTextOnFocus
              />
            ))}
          </View>

          <View style={styles.resendRow}>
            {canResend ? (
              <TouchableOpacity onPress={handleResend} activeOpacity={0.7}>
                <Text style={styles.resendActive}>Resend OTP</Text>
              </TouchableOpacity>
            ) : (
              <Text style={styles.resendTimer}>
                Didn't receive it? Resend in {resendSeconds}s
              </Text>
            )}
          </View>
        </View>
      )}

      <View style={styles.ctaContainer}>
        {step === 'phone' && (
          <Button
            label="Send OTP →"
            onPress={handleSendOTP}
            loading={loading}
            disabled={!phoneValid}
            fullWidth
            size="lg"
          />
        )}
        {step === 'otp' && (
          <Button
            label="Verify & Log In →"
            onPress={handleVerify}
            loading={loading}
            disabled={!otpComplete}
            fullWidth
            size="lg"
          />
        )}
      </View>

      {step === 'phone' && (
        <Text style={styles.footerNote}>
          🔒 We'll send a verification code to this number
        </Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.xl,
    paddingTop: Platform.OS === 'web' ? Spacing.xxxl : 80,
    minHeight: '100%',
  },
  backBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    marginBottom: Spacing.xl,
  },
  backText: {
    fontSize: 24,
    color: Colors.primary,
  },
  heading: {
    fontFamily: FontFamily.display,
    fontSize: FontSize.display,
    color: Colors.primary,
    marginBottom: Spacing.md,
  },
  sub: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.base,
    color: Colors.textMuted,
    lineHeight: 24,
    marginBottom: Spacing.xxl,
  },
  phoneDisplay: {
    fontFamily: FontFamily.semiBold,
    color: Colors.textPrimary,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.input,
    backgroundColor: Colors.surface,
    marginBottom: Spacing.xl,
    overflow: 'hidden',
    minHeight: 56,
  },
  countryCode: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    gap: Spacing.xs,
    borderRightWidth: 1,
    borderRightColor: Colors.border,
    height: '100%',
  },
  countryFlag: { fontSize: 20 },
  countryCodeText: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.base,
    color: Colors.textPrimary,
  },
  phoneInput: {
    flex: 1,
    paddingHorizontal: Spacing.base,
    fontFamily: FontFamily.regular,
    fontSize: FontSize.base,
    color: Colors.textPrimary,
    height: 56,
  },
  otpContainer: {
    gap: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  otpBox: {
    flex: 1,
    height: 56,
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
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  resendRow: {
    alignItems: 'center',
  },
  resendTimer: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
    color: Colors.textMuted,
  },
  resendActive: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.sm,
    color: Colors.primary,
    textDecorationLine: 'underline',
  },
  ctaContainer: {
    marginBottom: Spacing.xl,
  },
  footerNote: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
    color: Colors.textMuted,
    textAlign: 'center',
  },
});
