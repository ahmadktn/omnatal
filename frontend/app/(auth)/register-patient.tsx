// app/(auth)/register-patient.tsx

import React, { useState, useCallback, useRef, memo } from 'react';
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
  Shadow,
} from '@/constants/theme';
import { CheckInType } from '@/types';
import { useAuthStore } from '@/store/authStore';

const TOTAL_STEPS = 4;
const OTP_LENGTH = 6;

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

  // Step 1
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [showOTP, setShowOTP] = useState(false);
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const otpRefs = useRef<(TextInput | null)[]>([]);

  // Step 2
  const [weeksPregnant, setWeeksPregnant] = useState(20);
  const [prevPregnancies, setPrevPregnancies] = useState(0);
  const [prevDeliveries, setPrevDeliveries] = useState(0);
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
      if (!phoneVerified)
        newErrors.phone = 'Please verify your phone number';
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
  }, [step, fullName, age, phoneVerified, ecName, ecPhone, ecRelation]);

  const handleNext = useCallback(() => {
    if (!validateStep()) return;
    if (step < TOTAL_STEPS) setStep(s => s + 1);
    else {
      setAuth('mock_token_patient', {
        id: 'patient_001',
        fullName: fullName.trim(),
        phoneNumber: `+234${phone}`,
        role: 'patient',
        age: parseInt(age),
        weeksPregnant,
        previousPregnancies: prevPregnancies,
        previousDeliveries: prevDeliveries,
        hadHeavyBleeding: hadBleeding,
        hadHighBP,
        checkInPreference: checkInPref,
        emergencyContact: {
          name: ecName,
          phoneNumber: `+234${ecPhone}`,
          relationship: ecRelation,
        },
      });
      router.replace('/(patient)/home');
    }
  }, [step, validateStep, fullName, age, phone, weeksPregnant,
      prevPregnancies, prevDeliveries, hadBleeding, hadHighBP,
      checkInPref, ecName, ecPhone, ecRelation]);

  const handleBack = useCallback(() => {
    if (step > 1) setStep(s => s - 1);
    else router.replace('/(auth)/role-select');
  }, [step, router]);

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

  const ctaLabel = step === TOTAL_STEPS
    ? 'Get Started 🌸'
    : 'Next →';

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={handleBack}
          style={styles.backBtn}
        >
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.stepLabel}>
            Step {step} of {TOTAL_STEPS}
          </Text>
          <Text style={styles.stepTitle}>
            {stepTitles[step - 1]}
          </Text>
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

        {/* ══ STEP 1 — Personal Info ══ */}
        {step === 1 && (
          <View style={styles.stepContent}>
            <Text style={styles.stepHeading}>
              Tell us about yourself
            </Text>
            <Text style={styles.stepSub}>
              This helps us personalise your care experience
            </Text>

            <Input
              label="Full Name"
              placeholder="e.g. Amina Yusuf"
              value={fullName}
              onChangeText={t => {
                setFullName(t);
                if (errors.fullName)
                  setErrors(e => ({ ...e, fullName: '' }));
              }}
              error={errors.fullName}
            />

            <Input
              label="Age"
              placeholder="e.g. 28"
              value={age}
              onChangeText={t => {
                setAge(t);
                if (errors.age)
                  setErrors(e => ({ ...e, age: '' }));
              }}
              keyboardType="numeric"
              error={errors.age}
            />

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
                  <Text style={styles.verifyBtnText}>
                    Verify
                  </Text>
                </TouchableOpacity>
              )}
            </View>
            {errors.phone ? (
              <Text style={styles.errorText}>{errors.phone}</Text>
            ) : null}

            {/* OTP Boxes */}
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
          </View>
        )}

        {/* ══ STEP 2 — Pregnancy Info ══ */}
        {step === 2 && (
          <View style={styles.stepContent}>
            <Text style={styles.stepHeading}>
              Your pregnancy
            </Text>
            <Text style={styles.stepSub}>
              Help us understand your pregnancy history
            </Text>

            {/* Weeks Pregnant */}
            <Card style={styles.weekCard} variant="outlined">
              <Text style={styles.weekLabel}>Weeks Pregnant</Text>
              <Text style={styles.weekNumber}>
                {weeksPregnant} weeks
              </Text>
              <Text style={styles.fetalSize}>
                {fetalSize(weeksPregnant)}
              </Text>
              <View style={styles.weekSliderRow}>
                <TouchableOpacity
                  onPress={() =>
                    setWeeksPregnant(w => Math.max(4, w - 1))
                  }
                  style={styles.weekBtn}
                  activeOpacity={0.7}
                >
                  <Text style={styles.weekBtnText}>−</Text>
                </TouchableOpacity>
                <View style={styles.weekTrack}>
                  <View style={[
                    styles.weekFill,
                    {
                      width: `${((weeksPregnant - 4) / 38) * 100}%`,
                    },
                  ]} />
                </View>
                <TouchableOpacity
                  onPress={() =>
                    setWeeksPregnant(w => Math.min(42, w + 1))
                  }
                  style={styles.weekBtn}
                  activeOpacity={0.7}
                >
                  <Text style={styles.weekBtnText}>+</Text>
                </TouchableOpacity>
              </View>
            </Card>

            {/* Steppers */}
            <Card style={styles.stepperCard} variant="outlined">
              <Stepper
                label="Previous Pregnancies"
                value={prevPregnancies}
                onIncrement={() =>
                  setPrevPregnancies(v => Math.min(10, v + 1))
                }
                onDecrement={() =>
                  setPrevPregnancies(v => Math.max(0, v - 1))
                }
              />
              <View style={styles.divider} />
              <Stepper
                label="Previous Deliveries"
                value={prevDeliveries}
                onIncrement={() =>
                  setPrevDeliveries(v => Math.min(10, v + 1))
                }
                onDecrement={() =>
                  setPrevDeliveries(v => Math.max(0, v - 1))
                }
              />
            </Card>

            {/* Toggles */}
            <Card style={styles.stepperCard} variant="outlined">
              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>
                  Heavy bleeding after previous delivery?
                </Text>
                <Switch
                  value={hadBleeding}
                  onValueChange={setHadBleeding}
                  trackColor={{
                    true: Colors.primary,
                    false: Colors.border,
                  }}
                  thumbColor={Colors.surface}
                />
              </View>
              <View style={styles.divider} />
              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>
                  High blood pressure in previous pregnancy?
                </Text>
                <Switch
                  value={hadHighBP}
                  onValueChange={setHadHighBP}
                  trackColor={{
                    true: Colors.primary,
                    false: Colors.border,
                  }}
                  thumbColor={Colors.surface}
                />
              </View>
            </Card>
          </View>
        )}

        {/* ══ STEP 3 — Emergency Contact ══ */}
        {step === 3 && (
          <View style={styles.stepContent}>
            <Text style={styles.stepHeading}>
              Emergency Contact
            </Text>
            <Text style={styles.stepSub}>
              Who should we contact in case of an emergency?
            </Text>

            <Input
              label="Contact Full Name"
              placeholder="e.g. Musa Yusuf"
              value={ecName}
              onChangeText={t => {
                setEcName(t);
                if (errors.ecName)
                  setErrors(e => ({ ...e, ecName: '' }));
              }}
              error={errors.ecName}
            />

            <Input
              label="Contact Phone Number"
              placeholder="+234 800 000 0000"
              value={ecPhone}
              onChangeText={t => {
                setEcPhone(t);
                if (errors.ecPhone)
                  setErrors(e => ({ ...e, ecPhone: '' }));
              }}
              keyboardType="phone-pad"
              error={errors.ecPhone}
            />

            {/* Relationship Picker */}
            <Text style={styles.inputLabel}>Relationship</Text>
            <View style={styles.chipsContainer}>
              {RELATIONSHIPS.map(rel => (
                <TouchableOpacity
                  key={rel}
                  onPress={() => {
                    setEcRelation(rel);
                    if (errors.ecRelation)
                      setErrors(e => ({ ...e, ecRelation: '' }));
                  }}
                  style={[
                    styles.chip,
                    ecRelation === rel && styles.chipActive,
                  ]}
                  activeOpacity={0.8}
                >
                  <Text style={[
                    styles.chipText,
                    ecRelation === rel && styles.chipTextActive,
                  ]}>
                    {rel}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            {errors.ecRelation ? (
              <Text style={styles.errorText}>
                {errors.ecRelation}
              </Text>
            ) : null}
          </View>
        )}

        {/* ══ STEP 4 — Check-in Preference ══ */}
        {step === 4 && (
          <View style={styles.stepContent}>
            <Text style={styles.stepHeading}>
              How would you like to check in daily?
            </Text>
            <Text style={styles.stepSub}>
              You can always change this later in settings
            </Text>

            <TouchableOpacity
              onPress={() => setCheckInPref('voice')}
              activeOpacity={0.85}
              style={[
                styles.prefCard,
                checkInPref === 'voice' && styles.prefCardActive,
              ]}
            >
              <Text style={styles.prefEmoji}>🎙</Text>
              <View style={styles.prefText}>
                <Text style={styles.prefTitle}>Voice</Text>
                <Text style={styles.prefSub}>
                  Speak to Amara, your AI agent
                </Text>
                <View style={styles.recommendedBadge}>
                  <Text style={styles.recommendedText}>
                    Recommended
                  </Text>
                </View>
              </View>
              {checkInPref === 'voice' && (
                <Text style={styles.checkMark}>✓</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setCheckInPref('chat')}
              activeOpacity={0.85}
              style={[
                styles.prefCard,
                checkInPref === 'chat' && styles.prefCardActive,
              ]}
            >
              <Text style={styles.prefEmoji}>💬</Text>
              <View style={styles.prefText}>
                <Text style={styles.prefTitle}>Chat</Text>
                <Text style={styles.prefSub}>
                  Type with an AI assistant
                </Text>
              </View>
              {checkInPref === 'chat' && (
                <Text style={styles.checkMark}>✓</Text>
              )}
            </TouchableOpacity>
          </View>
        )}

      </ScrollView>

      {/* Footer CTA */}
      <View style={styles.footer}>
        <TouchableOpacity
          onPress={() => router.replace('/(auth)/login')}
          style={styles.loginLink}
        >
          <Text style={styles.loginText}>Already have an account? Log In</Text>
        </TouchableOpacity>
        <Button
          label={ctaLabel}
          onPress={handleNext}
          fullWidth
          size="lg"
        />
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
  backText: {
    fontSize: 24,
    color: Colors.primary,
  },
  headerCenter: { flex: 1, alignItems: 'center' },
  stepLabel: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  stepTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
    marginTop: 2,
  },
  progressBar: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.sm,
    gap: Spacing.xs,
    backgroundColor: Colors.surface,
  },
  progressSegment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  progressActive: { backgroundColor: Colors.primary },
  progressInactive: { backgroundColor: Colors.border },
  scroll: { flex: 1 },
  scrollContent: {
    padding: Spacing.xl,
    paddingBottom: Spacing.xxxl,
  },
  stepContent: { gap: Spacing.md },
  stepHeading: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.xl,
    color: Colors.textPrimary,
  },
  stepSub: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.base,
    color: Colors.textMuted,
    lineHeight: 22,
    marginBottom: Spacing.sm,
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
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.pill,
  },
  verifyBtnText: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.sm,
    color: Colors.primary,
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
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.card,
    padding: Spacing.base,
    gap: Spacing.md,
  },
  otpHint: {
    fontFamily: FontFamily.medium,
    fontSize: FontSize.sm,
    color: Colors.primary,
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
    borderColor: Colors.primary,
    backgroundColor: Colors.surface,
  },
  otpNote: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  weekCard: {
    padding: Spacing.base,
    alignItems: 'center',
    gap: Spacing.sm,
  },
  weekLabel: {
    fontFamily: FontFamily.medium,
    fontSize: FontSize.sm,
    color: Colors.textMuted,
  },
  weekNumber: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.xxl,
    color: Colors.primary,
  },
  fetalSize: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
    color: Colors.textMuted,
  },
  weekSliderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    width: '100%',
  },
  weekBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekBtnText: {
    fontSize: 20,
    color: Colors.primary,
    fontFamily: FontFamily.bold,
  },
  weekTrack: {
    flex: 1,
    height: 6,
    backgroundColor: Colors.border,
    borderRadius: 3,
    overflow: 'hidden',
  },
  weekFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 3,
  },
  stepperCard: {
    padding: Spacing.base,
    gap: Spacing.xs,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
  },
  stepperLabel: {
    fontFamily: FontFamily.medium,
    fontSize: FontSize.base,
    color: Colors.textPrimary,
    flex: 1,
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  stepperBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperBtnText: {
    fontSize: 18,
    color: Colors.primary,
    fontFamily: FontFamily.bold,
  },
  stepperValue: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.lg,
    color: Colors.textPrimary,
    minWidth: 28,
    textAlign: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
    gap: Spacing.base,
  },
  toggleLabel: {
    fontFamily: FontFamily.medium,
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
    lineHeight: 20,
    flex: 1,
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  chipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  chipText: {
    fontFamily: FontFamily.medium,
    fontSize: FontSize.sm,
    color: Colors.textMuted,
  },
  chipTextActive: {
    color: Colors.primary,
  },
  prefCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.card,
    borderWidth: 1.5,
    borderColor: Colors.border,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    gap: Spacing.base,
    ...Shadow.sm,
  },
  prefCardActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  prefEmoji: { fontSize: 36 },
  prefText: { flex: 1, gap: 4 },
  prefTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
  },
  prefSub: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
    color: Colors.textMuted,
  },
  recommendedBadge: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.pill,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  recommendedText: {
    fontFamily: FontFamily.medium,
    fontSize: FontSize.xs,
    color: Colors.surface,
  },
  checkMark: {
    fontSize: 22,
    color: Colors.primary,
    fontFamily: FontFamily.bold,
  },
  footer: {
    padding: Spacing.base,
    paddingBottom: Platform.OS === 'web' ? Spacing.xl : Spacing.xxxl,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: Spacing.md,
  },
  loginLink: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  loginText: {
    fontFamily: FontFamily.medium,
    fontSize: FontSize.sm,
    color: Colors.primary,
  },
});
