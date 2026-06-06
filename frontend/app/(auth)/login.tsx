import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Platform,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '@/components/ui/Button';
import {
  Colors,
  FontFamily,
  FontSize,
  Spacing,
  Radius,
} from '@/constants/theme';
import { useAuthStore } from '@/store/authStore';
import {
  loginUser,
  saveToken,
  saveRefreshToken,
} from '@/services/authService';
import { moderateScale, responsivePadding } from '@/constants/responsive';

export default function LoginScreen() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  
  const [step, setStep] = useState<'phone' | 'password'>('phone');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loginError, setLoginError] = useState('');
  
  const phoneValid = phone.replace(/\D/g, '').length >= 10;
  const passwordValid = password.length >= 8;

  const handleContinue = () => {
    if (phoneValid) {
      setStep('password');
      setLoginError('');
    }
  };

  const handleLogin = useCallback(async () => {
    if (!passwordValid) return;
    setLoading(true);
    setLoginError('');
    try {
      const result = await loginUser(
        `+234${phone}`,
        password
      );

      saveToken(result.access_token);
      saveRefreshToken(result.refresh_token);

      await setAuth(result.access_token, {
        id: result.user_id,
        fullName: 'User',
        phoneNumber: `+234${phone}`,
        role: result.role as any,
        age: 0,
        weeksPregnant: 0,
        previousPregnancies: 0,
        previousDeliveries: 0,
        hadHeavyBleeding: false,
        hadHighBP: false,
        checkInPreference: 'voice',
        emergencyContact: {
          name: '',
          phoneNumber: '',
          relationship: '',
        },
      });

      if (result.role === 'chw') {
        router.replace('/(chw)/chw-home');
      } else {
        router.replace('/(patient)/home');
      }
    } catch (error: any) {
      setLoginError(
        error?.response?.data?.detail ?? error?.message ??
        'Incorrect phone or password.'
      );
    } finally {
      setLoading(false);
    }
  }, [phone, password, passwordValid, setAuth, router]);

  const handleForgotPassword = () => {
    Alert.alert('Forgot Password', 'Contact support to reset your password');
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <TouchableOpacity
        onPress={() => step === 'password' ? setStep('phone') : router.replace('/role-select')}
        style={styles.backBtn}
        activeOpacity={0.7}
      >
        <Text style={styles.backText}>←</Text>
      </TouchableOpacity>

      <Text style={[styles.heading, { fontStyle: 'italic' }]}>
        {step === 'phone' ? 'Welcome back' : 'Enter your password'}
      </Text>
      <Text style={styles.sub}>
        {step === 'phone' 
          ? 'Enter your phone number to continue' 
          : `Hi ${phone}`}
      </Text>

      {step === 'phone' ? (
        <View style={styles.form}>
          <Text style={styles.inputLabel}>Phone Number</Text>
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
          <View style={styles.ctaContainer}>
            <Button
              label="Continue →"
              onPress={handleContinue}
              disabled={!phoneValid}
              fullWidth
              size="lg"
            />
          </View>
        </View>
      ) : (
        <View style={styles.form}>
          <Text style={styles.inputLabel}>Password</Text>
          <View style={styles.passwordRow}>
            <TextInput
              style={styles.passwordInput}
              value={password}
              onChangeText={setPassword}
              placeholder="Min. 8 characters"
              placeholderTextColor={Colors.textMuted}
              secureTextEntry={!showPassword}
            />
            <TouchableOpacity 
              onPress={() => setShowPassword(!showPassword)}
              style={styles.eyeIcon}
            >
              <Text style={{ fontSize: 20 }}>{showPassword ? '👁️' : '🙈'}</Text>
            </TouchableOpacity>
          </View>
          
          {loginError ? (
            <Text style={styles.loginError}>
              {loginError}
            </Text>
          ) : null}

          <View style={styles.ctaContainer}>
            <Button
              label="Log In →"
              onPress={handleLogin}
              loading={loading}
              disabled={!passwordValid}
              fullWidth
              size="lg"
            />
          </View>
          
          <TouchableOpacity onPress={handleForgotPassword} style={styles.forgotBtn}>
            <Text style={styles.forgotText}>Forgot password?</Text>
          </TouchableOpacity>
        </View>
      )}

      <TouchableOpacity
        onPress={() => router.replace('/role-select')}
        style={styles.registerLink}
      >
        <Text style={styles.registerText}>
          Don't have an account? <Text style={{ color: Colors.primary, fontWeight: 'bold' }}>Sign Up</Text>
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: responsivePadding, paddingTop: Platform.OS === 'web' ? Spacing.xxl : 80, paddingBottom: 40, flexGrow: 1 },
  backBtn: { width: 40, height: 40, justifyContent: 'center', marginBottom: moderateScale(Spacing.xl) },
  backText: { fontSize: moderateScale(24), color: Colors.primary },
  heading: { fontFamily: FontFamily.display, fontSize: moderateScale(40), color: Colors.primary, marginBottom: moderateScale(Spacing.md) },
  sub: { fontFamily: FontFamily.regular, fontSize: moderateScale(16), color: Colors.textMuted, lineHeight: 24, marginBottom: moderateScale(Spacing.xxl) },
  form: { gap: Spacing.md, marginBottom: moderateScale(Spacing.xl) },
  inputLabel: { fontFamily: FontFamily.medium, fontSize: FontSize.sm, color: Colors.textPrimary, marginBottom: -Spacing.xs },
  phoneRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.input, backgroundColor: Colors.surface, overflow: 'hidden', minHeight: 56 },
  countryCode: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.md, gap: Spacing.xs, borderRightWidth: 1, borderRightColor: Colors.border, height: '100%' },
  countryFlag: { fontSize: 20 },
  countryCodeText: { fontFamily: FontFamily.semiBold, fontSize: FontSize.base, color: Colors.textPrimary },
  phoneInput: { flex: 1, paddingHorizontal: Spacing.base, fontFamily: FontFamily.regular, fontSize: FontSize.base, color: Colors.textPrimary, height: 56 },
  passwordRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.input, backgroundColor: Colors.surface, overflow: 'hidden', minHeight: 56 },
  passwordInput: { flex: 1, paddingHorizontal: Spacing.base, fontFamily: FontFamily.regular, fontSize: FontSize.base, color: Colors.textPrimary, height: 56 },
  eyeIcon: { paddingHorizontal: Spacing.md },
  ctaContainer: { marginTop: Spacing.md },
  loginError: { fontFamily: FontFamily.regular, fontSize: FontSize.sm, color: Colors.danger, textAlign: 'center', marginTop: Spacing.sm },
  forgotBtn: { alignItems: 'center', marginTop: Spacing.sm },
  forgotText: { fontFamily: FontFamily.medium, fontSize: FontSize.sm, color: Colors.textMuted },
  registerLink: { alignItems: 'center', marginTop: 'auto', paddingVertical: Spacing.lg },
  registerText: { fontFamily: FontFamily.regular, fontSize: FontSize.sm, color: Colors.textMuted },
});
