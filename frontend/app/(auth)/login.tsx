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
  Shadow,
} from '@/constants/theme';
import { useAuthStore } from '@/store/authStore';
import { authService } from '@/services/authService';
import { moderateScale, responsivePadding } from '@/constants/responsive';

export default function LoginScreen() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const phoneValid = phone.replace(/\D/g, '').length >= 10;
  const canSubmit = phoneValid && password.length >= 8;

  const handleLogin = useCallback(async () => {
    setLoading(true);
    try {
      const formattedPhone = `+234${phone.replace(/^0+/, '')}`;
      const authData = await authService.login(formattedPhone, password);
      
      // Fetch the full profile to populate the store
      const user = await authService.getCurrentUser();
      
      if (user) {
        await setAuth(authData.access_token, authData.refresh_token, user);
        
        if (user.role === 'chw') {
          router.replace('/(chw)/');
        } else {
          router.replace('/home');
        }
      }
    } catch (error: any) {
      console.error('Login failed:', error);
      Alert.alert('Login Failed', error.response?.data?.detail || 'Please check your credentials and try again.');
    } finally {
      setLoading(false);
    }
  }, [phone, password, setAuth, router]);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <TouchableOpacity
        onPress={() => router.replace('/role-select')}
        style={styles.backBtn}
        activeOpacity={0.7}
      >
        <Text style={styles.backText}>←</Text>
      </TouchableOpacity>

      <Text style={styles.heading}>Welcome back</Text>
      <Text style={styles.sub}>
        Enter your credentials to continue
      </Text>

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
            style={styles.eyeBtn}
          >
            <Text style={styles.eyeText}>{showPassword ? 'Hide' : 'Show'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.ctaContainer}>
        <Button
          label="Log In →"
          onPress={handleLogin}
          loading={loading}
          disabled={!canSubmit}
          fullWidth
          size="lg"
        />
      </View>

      <TouchableOpacity 
        onPress={() => router.push('/role-select')} 
        style={styles.footerLink}
      >
        <Text style={styles.footerLinkText}>
          Don't have an account? <Text style={styles.linkHighlight}>Register</Text>
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: responsivePadding,
    paddingTop: Platform.OS === 'web' ? Spacing.xxl : 80,
    paddingBottom: 40,
    flexGrow: 1,
  },
  backBtn: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    marginBottom: moderateScale(Spacing.xl),
  },
  backText: {
    fontSize: moderateScale(24),
    color: Colors.primary,
  },
  heading: {
    fontFamily: FontFamily.display,
    fontSize: moderateScale(40),
    color: Colors.primary,
    marginBottom: moderateScale(Spacing.md),
  },
  sub: {
    fontFamily: FontFamily.regular,
    fontSize: moderateScale(16),
    color: Colors.textMuted,
    lineHeight: 24,
    marginBottom: moderateScale(Spacing.xxl),
  },
  form: {
    gap: Spacing.md,
    marginBottom: moderateScale(Spacing.xl),
  },
  inputLabel: {
    fontFamily: FontFamily.medium,
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
    marginBottom: -Spacing.xs,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.input,
    backgroundColor: Colors.surface,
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
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: Radius.input,
    backgroundColor: Colors.surface,
    minHeight: 56,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: Spacing.base,
    fontFamily: FontFamily.regular,
    fontSize: FontSize.base,
    color: Colors.textPrimary,
    height: 56,
  },
  eyeBtn: {
    paddingHorizontal: Spacing.md,
  },
  eyeText: {
    fontFamily: FontFamily.medium,
    fontSize: FontSize.sm,
    color: Colors.primary,
  },
  ctaContainer: {
    marginBottom: moderateScale(Spacing.xl),
  },
  footerLink: {
    alignItems: 'center',
  },
  footerLinkText: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
    color: Colors.textMuted,
  },
  linkHighlight: {
    color: Colors.primary,
    fontFamily: FontFamily.semiBold,
  },
});
