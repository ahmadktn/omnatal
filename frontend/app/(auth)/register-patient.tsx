import React, { useState, useCallback, memo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  TextInput,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';
import {
  Colors,
  FontFamily,
  FontSize,
  Spacing,
  Radius,
} from '@/constants/theme';
import { CheckInType } from '@/types';
import {
  registerUser,
  loginUser,
  saveToken,
  saveRefreshToken,
} from '@/services/authService';
import { updateProfile } from '@/services/patientService';
import { useAuthStore } from '@/store/authStore';
import { 
  moderateScale, 
  responsivePadding,
} from '@/constants/responsive';
import { ArrowLeft } from 'lucide-react-native';

const TOTAL_STEPS = 4;

const RELATIONSHIPS = [
  'Husband', 'Mother', 'Father',
  'Sister', 'Brother', 'Aunt',
  'Uncle', 'Friend', 'Other',
];

const fetalSize = (weeks: number): string => {
  if (weeks <= 6) return '🫘 size of a lentil';
  if (weeks <= 8) return '🫐 size of a blueberry';
  if (weeks <= 10) return '🍓 size of a strawberry';
  if (weeks <= 12) return '🍋 size of a lime';
  if (weeks <= 16) return '🥑 size of an avocado';
  if (weeks <= 20) return '🍌 size of a banana';
  if (weeks <= 24) return '🌽 size of corn';
  if (weeks <= 28) return '🥥 size of a coconut';
  if (weeks <= 32) return '🍍 size of a pineapple';
  if (weeks <= 36) return '🎃 size of a small pumpkin';
  return '🍉 size of a watermelon';
};

const ProgressBar = memo(({ current, total }: {
  current: number; total: number;
}) => (
  <View style={styles.progressBar}>
    {Array.from({ length: total }).map((_, i) => (
      <View
        key={i}
        style={[
          styles.progressSegment,
          i < current
            ? styles.progressActive
            : styles.progressInactive,
        ]}
      />
    ))}
  </View>
));

const Stepper = memo(({
  label, value, onIncrement, onDecrement,
}: {
  label: string; value: number;
  onIncrement: () => void; onDecrement: () => void;
}) => (
  <View style={styles.stepperRow}>
    <Text style={styles.stepperLabel}>{label}</Text>
    <View style={styles.stepperControls}>
      <TouchableOpacity
        onPress={onDecrement}
        style={styles.stepperBtn}
        activeOpacity={0.7}
      >
        <Text style={styles.stepperBtnText}>−</Text>
      </TouchableOpacity>
      <Text style={styles.stepperValue}>{value}</Text>
      <TouchableOpacity
        onPress={onIncrement}
        style={styles.stepperBtn}
        activeOpacity={0.7}
      >
        <Text style={styles.stepperBtnText}>+</Text>
      </TouchableOpacity>
    </View>
  </View>
));

export default function RegisterPatientScreen() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Step 1
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  // Step 2
  const [gestationalWeek, setGestationalWeek] = useState(20);
  const [gravida, setGravida] = useState(0);
  const [parity, setParity] = useState(0);
  const [hadBleeding, setHadBleeding] = useState(false);
  const [hadHighBP, setHadHighBP] = useState(false);

  // Step 3
  const [ecName, setEcName] = useState('');
  const [ecPhone, setEcPhone] = useState('');
  const [ecRelation, setEcRelation] = useState('');

  // Step 4
  const [checkInPref, setCheckInPref] = useState<CheckInType>('voice');

  const stepTitles = [
    'Personal Info',
    'Pregnancy Info',
    'Emergency Contact',
    'Check-in Preference',
  ];

  const validateStep = useCallback((): boolean => {
    const newErrors: Record<string, string> = {};
    if (step === 1) {
      if (!fullName.trim() || fullName.trim().length < 2)
        newErrors.fullName = 'Please enter your full name';
      if (!age || isNaN(Number(age)) ||
          Number(age) < 10 || Number(age) > 60)
        newErrors.age = 'Please enter a valid age (10–60)';
      if (phone.replace(/\D/g, '').length < 10)
        newErrors.phone = 'Please enter a valid phone number';
      if (password.length < 8)
        newErrors.password = 'Password must be at least 8 characters';
    }
    if (step === 3) {
      if (!ecName.trim() || ecName.trim().length < 2)
        newErrors.ecName = 'Please enter contact name';
      if (!ecPhone || ecPhone.replace(/\D/g, '').length < 10)
        newErrors.ecPhone = 'Please enter a valid phone number';
      if (!ecRelation)
        newErrors.ecRelation = 'Please select a relationship';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [step, fullName, age, phone, password, ecName, ecPhone, ecRelation]);

  const handleNext = useCallback(async () => {
    if (!validateStep()) return;
    if (step < TOTAL_STEPS) setStep(s => s + 1);
  }, [step, validateStep]);

  const handleFinish = useCallback(async () => {
    setLoading(true);
    setSubmitError('');
    try {
      // Step 1: Register the account
      await registerUser({
        phone: `+234${phone}`,
        password,
        role: 'patient',
        full_name: fullName.trim(),
        age: parseInt(age) || undefined,
        gestational_week: gestationalWeek,
        gravida,
        parity,
      });

      // Step 2: Login to get the token
      const loginResult = await loginUser(
        `+234${phone}`,
        password
      );

      // Step 3: Save tokens
      saveToken(loginResult.access_token);
      saveRefreshToken(loginResult.refresh_token);

      // Step 4: Set auth state
      await setAuth(loginResult.access_token, {
        id: loginResult.user_id,
        fullName: fullName.trim(),
        phoneNumber: `+234${phone}`,
        role: 'patient',
        age: parseInt(age) || 0,
        weeksPregnant: gestationalWeek,
        previousPregnancies: gravida,
        previousDeliveries: parity,
        hadHeavyBleeding: false,
        hadHighBP: false,
        checkInPreference: checkInPref,
        emergencyContact: {
          name: ecName,
          phoneNumber: `+234${ecPhone}`,
          relationship: ecRelation,
        },
      });

      router.replace('/(patient)');
    } catch (error: any) {
      setSubmitError(
        error?.response?.data?.detail ?? error?.message ??
        'Registration failed. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, [fullName, phone, password, age, gestationalWeek, gravida, parity, checkInPref, ecName, ecPhone, ecRelation, setAuth, router]);

  const handleBack = useCallback(() => {
    if (step > 1) setStep(s => s - 1);
    else router.replace('/role-select');
  }, [step, router]);

  const ctaLabel = step === TOTAL_STEPS
    ? 'Get Started 🌸'
    : 'Next →';

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backBtn}>
          <ArrowLeft size={24} color={Colors.primary} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.stepLabel}>Step {step} of {TOTAL_STEPS}</Text>
          <Text style={styles.stepTitle}>{stepTitles[step - 1]}</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <ProgressBar current={step} total={TOTAL_STEPS} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.stepContainer}>
          {step === 1 && (
            <View style={styles.stepContent}>
              <Text style={styles.stepHeading}>Tell us about yourself</Text>
              <Text style={styles.stepSub}>This helps us personalise your care experience</Text>

              <Input
                label="Full Name"
                placeholder="e.g. Amina Yusuf"
                value={fullName}
                onChangeText={setFullName}
                error={errors.fullName}
              />

              <Input
                label="Age"
                placeholder="e.g. 28"
                value={age}
                onChangeText={setAge}
                keyboardType="numeric"
                error={errors.age}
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
              )}
          {step === 2 && (
            <View style={styles.stepContent}>
              <Text style={styles.stepHeading}>Your pregnancy</Text>
              <Text style={styles.stepSub}>Help us understand your pregnancy history</Text>

              <Card style={styles.weekCard} variant="outlined">
                <Text style={styles.weekLabel}>Weeks Pregnant</Text>
                <Text style={styles.weekNumber}>{gestationalWeek} weeks</Text>
                <Text style={styles.fetalSize}>{fetalSize(gestationalWeek)}</Text>
                <View style={styles.weekSliderRow}>
                  <TouchableOpacity onPress={() => setGestationalWeek(w => Math.max(4, w - 1))} style={styles.weekBtn}>
                    <Text style={styles.weekBtnText}>−</Text>
                  </TouchableOpacity>
                  <View style={styles.weekTrack}>
                    <View style={[styles.weekFill, { width: `${((gestationalWeek - 4) / 38) * 100}%` }]} />
                  </View>
                  <TouchableOpacity onPress={() => setGestationalWeek(w => Math.min(42, w + 1))} style={styles.weekBtn}>
                    <Text style={styles.weekBtnText}>+</Text>
                  </TouchableOpacity>
                </View>
              </Card>

              <Card style={styles.stepperCard} variant="outlined">
                <Stepper
                  label="Previous Pregnancies"
                  value={gravida}
                  onIncrement={() => setGravida(v => Math.min(10, v + 1))}
                  onDecrement={() => setGravida(v => Math.max(0, v - 1))}
                />
                <View style={styles.divider} />
                <Stepper
                  label="Previous Deliveries"
                  value={parity}
                  onIncrement={() => setParity(v => Math.min(10, v + 1))}
                  onDecrement={() => setParity(v => Math.max(0, v - 1))}
                />
              </Card>

              <Card style={styles.stepperCard} variant="outlined">
                <View style={styles.toggleRow}>
                  <Text style={styles.toggleLabel}>Heavy bleeding after previous delivery?</Text>
                  <Switch value={hadBleeding} onValueChange={setHadBleeding} trackColor={{ true: Colors.primary, false: Colors.border }} />
                </View>
                <View style={styles.divider} />
                <View style={styles.toggleRow}>
                  <Text style={styles.toggleLabel}>High blood pressure in previous pregnancy?</Text>
                  <Switch value={hadHighBP} onValueChange={setHadHighBP} trackColor={{ true: Colors.primary, false: Colors.border }} />
                </View>
              </Card>
            </View>
          )}

          {step === 3 && (
            <View style={styles.stepContent}>
              <Text style={styles.stepHeading}>Emergency Contact</Text>
              <Text style={styles.stepSub}>Who should we contact in case of an emergency?</Text>

              <Input
                label="Contact Full Name"
                placeholder="e.g. Musa Yusuf"
                value={ecName}
                onChangeText={setEcName}
                error={errors.ecName}
              />

              <Input
                label="Contact Phone Number"
                placeholder="+234 800 000 0000"
                value={ecPhone}
                onChangeText={setEcPhone}
                keyboardType="phone-pad"
                error={errors.ecPhone}
              />

              <Text style={styles.inputLabel}>Relationship</Text>
              <View style={styles.chipsContainer}>
                {RELATIONSHIPS.map(rel => (
                  <TouchableOpacity
                    key={rel}
                    onPress={() => setEcRelation(rel)}
                    style={[styles.chip, ecRelation === rel && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, ecRelation === rel && styles.chipTextActive]}>{rel}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              {errors.ecRelation && <Text style={styles.errorText}>{errors.ecRelation}</Text>}
            </View>
          )}

          {step === 4 && (
            <View style={styles.stepContent}>
              <Text style={styles.stepHeading}>How would you like to check in daily?</Text>
              <Text style={styles.stepSub}>You can always change this later in settings</Text>

              <TouchableOpacity onPress={() => setCheckInPref('voice')} style={[styles.prefCard, checkInPref === 'voice' && styles.prefCardActive]}>
                <Text style={styles.prefEmoji}>🎙</Text>
                <View style={styles.prefText}>
                  <Text style={styles.prefTitle}>Voice</Text>
                  <Text style={styles.prefSub}>Speak to Amara, your AI agent</Text>
                  <View style={styles.recommendedBadge}><Text style={styles.recommendedText}>Recommended</Text></View>
                </View>
                {checkInPref === 'voice' && <Text style={styles.checkMark}>✓</Text>}
              </TouchableOpacity>

              <TouchableOpacity onPress={() => setCheckInPref('chat')} style={[styles.prefCard, checkInPref === 'chat' && styles.prefCardActive]}>
                <Text style={styles.prefEmoji}>💬</Text>
                <View style={styles.prefText}>
                  <Text style={styles.prefTitle}>Chat</Text>
                  <Text style={styles.prefSub}>Type with an AI assistant</Text>
                </View>
                {checkInPref === 'chat' && <Text style={styles.checkMark}>✓</Text>}
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        {submitError ? (
          <Text style={styles.submitError}>
            {submitError}
          </Text>
        ) : null}
        <TouchableOpacity onPress={() => router.replace('/login')} style={styles.loginLink}>
          <Text style={styles.loginText}>Already have an account? Log In</Text>
        </TouchableOpacity>
        <Button label={ctaLabel} onPress={step === TOTAL_STEPS ? handleFinish : handleNext} loading={loading} fullWidth size="lg" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.base,
    paddingTop: Platform.OS === 'web' ? moderateScale(Spacing.lg) : 52,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  backText: { fontSize: 24, color: Colors.primary },
  headerCenter: { flex: 1, alignItems: 'center' },
  stepLabel: { fontFamily: FontFamily.regular, fontSize: FontSize.xs, color: Colors.textMuted, textTransform: 'uppercase', letterSpacing: 1 },
  stepTitle: { fontFamily: FontFamily.semiBold, fontSize: FontSize.md, color: Colors.textPrimary, marginTop: 2 },
  progressBar: { flexDirection: 'row', paddingHorizontal: Spacing.base, paddingVertical: Spacing.sm, gap: Spacing.xs, backgroundColor: Colors.surface },
  progressSegment: { flex: 1, height: 4, borderRadius: 2 },
  progressActive: { backgroundColor: Colors.primary },
  progressInactive: { backgroundColor: Colors.border },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: responsivePadding, paddingTop: moderateScale(Spacing.xl), paddingBottom: 40, flexGrow: 1 },
  stepContainer: { flex: 1 },
  stepContent: { gap: moderateScale(Spacing.md) },
  stepHeading: { fontFamily: FontFamily.bold, fontSize: moderateScale(FontSize.xl), color: Colors.textPrimary },
  stepSub: { fontFamily: FontFamily.regular, fontSize: moderateScale(16), color: Colors.textMuted, lineHeight: 22, marginBottom: Spacing.sm },
  inputLabel: { fontFamily: FontFamily.medium, fontSize: moderateScale(FontSize.sm), color: Colors.textPrimary, marginBottom: Spacing.xs },
  phoneRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.input, backgroundColor: Colors.surface, overflow: 'hidden', minHeight: 50, marginBottom: Spacing.xs },
  phoneRowError: { borderColor: Colors.danger },
  countryCode: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.md, gap: Spacing.xs, borderRightWidth: 1, borderRightColor: Colors.border, height: '100%' },
  countryFlag: { fontSize: 18 },
  countryCodeText: { fontFamily: FontFamily.semiBold, fontSize: FontSize.sm, color: Colors.textPrimary },
  phoneInput: { flex: 1, paddingHorizontal: Spacing.base, fontFamily: FontFamily.regular, fontSize: FontSize.base, color: Colors.textPrimary, height: 50 },
  errorText: { fontFamily: FontFamily.regular, fontSize: FontSize.xs, color: Colors.danger, marginTop: 2, marginBottom: Spacing.xs },
  weekCard: { padding: Spacing.base, alignItems: 'center', gap: Spacing.sm },
  weekLabel: { fontFamily: FontFamily.medium, fontSize: FontSize.sm, color: Colors.textMuted },
  weekNumber: { fontFamily: FontFamily.bold, fontSize: FontSize.xxl, color: Colors.primary },
  fetalSize: { fontFamily: FontFamily.regular, fontSize: FontSize.sm, color: Colors.textMuted },
  weekSliderRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, width: '100%' },
  weekBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  weekBtnText: { fontSize: 20, color: Colors.primary, fontFamily: FontFamily.bold },
  weekTrack: { flex: 1, height: 6, backgroundColor: Colors.border, borderRadius: 3, overflow: 'hidden' },
  weekFill: { height: '100%', backgroundColor: Colors.primary, borderRadius: 3 },
  stepperCard: { padding: Spacing.base, gap: Spacing.xs },
  stepperRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: Spacing.sm },
  stepperLabel: { fontFamily: FontFamily.medium, fontSize: FontSize.base, color: Colors.textPrimary, flex: 1 },
  stepperControls: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  stepperBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  stepperBtnText: { fontSize: 18, color: Colors.primary, fontFamily: FontFamily.bold },
  stepperValue: { fontFamily: FontFamily.bold, fontSize: FontSize.lg, color: Colors.textPrimary, minWidth: 28, textAlign: 'center' },
  divider: { height: 1, backgroundColor: Colors.border },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: Spacing.sm, gap: Spacing.base },
  toggleLabel: { fontFamily: FontFamily.medium, fontSize: FontSize.sm, color: Colors.textPrimary, lineHeight: 20, flex: 1 },
  chipsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginBottom: Spacing.xs },
  chip: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderRadius: Radius.pill, borderWidth: 1.5, borderColor: Colors.border, backgroundColor: Colors.surface },
  chipActive: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  chipText: { fontFamily: FontFamily.medium, fontSize: FontSize.sm, color: Colors.textMuted },
  chipTextActive: { color: Colors.primary },
  prefCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface, borderRadius: Radius.card, borderWidth: 1.5, borderColor: Colors.border, padding: Spacing.lg, marginBottom: Spacing.md, gap: Spacing.base },
  prefCardActive: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  prefEmoji: { fontSize: 36 },
  prefText: { flex: 1, gap: 4 },
  prefTitle: { fontFamily: FontFamily.semiBold, fontSize: FontSize.md, color: Colors.textPrimary },
  prefSub: { fontFamily: FontFamily.regular, fontSize: FontSize.sm, color: Colors.textMuted },
  recommendedBadge: { backgroundColor: Colors.primary, paddingHorizontal: Spacing.sm, paddingVertical: 2, borderRadius: Radius.pill, alignSelf: 'flex-start', marginTop: 4 },
  recommendedText: { fontFamily: FontFamily.medium, fontSize: FontSize.xs, color: Colors.surface },
  checkMark: { fontSize: 22, color: Colors.primary, fontFamily: FontFamily.bold },
  footer: { padding: Spacing.base, paddingBottom: Platform.OS === 'web' ? Spacing.xl : 40, backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.border, gap: Spacing.md },
  loginLink: { alignItems: 'center', paddingVertical: Spacing.sm },
  loginText: { fontFamily: FontFamily.medium, fontSize: FontSize.sm, color: Colors.primary },
  submitError: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
    color: Colors.danger,
    textAlign: 'center',
    marginTop: Spacing.sm,
  },
});
