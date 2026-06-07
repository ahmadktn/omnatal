// app/(auth)/registration.tsx

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Colors, FontFamily, FontSize, Spacing, Radius, Shadow } from '@/constants/theme';
import Animated, { FadeInUp, FadeInDown } from 'react-native-reanimated';
import { ArrowLeft } from 'lucide-react-native';

const STEPS = [
  { id: 1, label: 'Personal', title: 'Personal Information' },
  { id: 2, label: 'Contact', title: 'Contact Details' },
  { id: 3, label: 'Verify', title: 'Phone Verification' },
];

export default function RegistrationScreen() {
  const router = useRouter();
  const { role } = useLocalSearchParams<{ role: string }>();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);

  // Step 1: Personal Info
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');

  // Step 2: Contact Info
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  // Step 3: OTP
  const [otp, setOtp] = useState(['', '', '', '', '', '']);

  const isStep1Valid = firstName.length > 0 && lastName.length > 0 && email.includes('@');
  const isStep2Valid = phone.length >= 10 && address.length > 0;
  const isStep3Valid = otp.join('').length === 6;

  const handleNext = () => {
    if (currentStep < 3) {
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }
  };

  const handlePrev = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleComplete = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      router.replace('/login');
    }, 1500);
  };

  const handleOtpChange = (value: string, index: number) => {
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <Animated.View entering={FadeInUp.springify()} style={styles.stepContent}>
            <Input
              label="First Name"
              placeholder="John"
              value={firstName}
              onChangeText={setFirstName}
              autoFocus
            />
            <Input
              label="Last Name"
              placeholder="Doe"
              value={lastName}
              onChangeText={setLastName}
              style={{ marginTop: Spacing.md }}
            />
            <Input
              label="Email"
              placeholder="john@example.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              style={{ marginTop: Spacing.md }}
            />
          </Animated.View>
        );

      case 2:
        return (
          <Animated.View entering={FadeInUp.springify()} style={styles.stepContent}>
            <Input
              label="Phone Number"
              placeholder="+234 800 000 0000"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              autoFocus
            />
            <Input
              label="Address"
              placeholder="123 Main Street, City"
              value={address}
              onChangeText={setAddress}
              style={{ marginTop: Spacing.md }}
              multiline
            />
          </Animated.View>
        );

      case 3:
        return (
          <Animated.View entering={FadeInUp.springify()} style={styles.stepContent}>
            <Text style={styles.otpLabel}>Enter the verification code sent to:</Text>
            <Text style={styles.phoneNumber}>{phone}</Text>

            <View style={styles.otpContainer}>
              {otp.map((digit, index) => (
                <TextInput
                  key={index}
                  style={[
                    styles.otpInput,
                    digit ? styles.otpInputActive : null
                  ]}
                  value={digit}
                  onChangeText={(value) => handleOtpChange(value, index)}
                  keyboardType="number-pad"
                  maxLength={1}
                  autoFocus={index === 0}
                />
              ))}
            </View>

            <TouchableOpacity>
              <Text style={styles.resendText}>Didn't receive code? Resend</Text>
            </TouchableOpacity>
          </Animated.View>
        );

      default:
        return null;
    }
  };

  const canContinue = () => {
    switch (currentStep) {
      case 1:
        return isStep1Valid;
      case 2:
        return isStep2Valid;
      case 3:
        return isStep3Valid;
      default:
        return false;
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View entering={FadeInUp.delay(200).springify()} style={styles.header}>
          <TouchableOpacity
            onPress={handlePrev}
            disabled={currentStep === 1}
            style={[styles.backBtn, currentStep === 1 && styles.backBtnDisabled]}
          >
            <ArrowLeft size={24} color={Colors.primary} />
          </TouchableOpacity>
          <Text style={styles.title}>{STEPS[currentStep - 1].title}</Text>
          <Text style={styles.stepIndicator}>
            Step {currentStep} of {STEPS.length}
          </Text>
        </Animated.View>

        <View style={styles.progressBar}>
          <View
            style={[
              styles.progressFill,
              { width: `${(currentStep / STEPS.length) * 100}%` },
            ]}
          />
        </View>

        {renderStepContent()}

        <View style={styles.buttonContainer}>
          <Button
            label={currentStep === 3 ? 'Complete Registration' : 'Next'}
            onPress={handleNext}
            loading={loading}
            disabled={!canContinue()}
            fullWidth
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    padding: Spacing.xl,
    paddingTop: Spacing.lg,
  },
  header: {
    marginBottom: Spacing.xxl,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
    ...Shadow.sm,
  },
  backBtnDisabled: {
    opacity: 0.3,
  },
  backIcon: {
    fontSize: 24,
    color: Colors.primary,
  },
  title: {
    fontFamily: FontFamily.display,
    fontSize: FontSize.xxl,
    color: Colors.primary,
    marginBottom: Spacing.sm,
  },
  stepIndicator: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  progressBar: {
    height: 4,
    backgroundColor: Colors.surface,
    borderRadius: Radius.sm,
    marginBottom: Spacing.xl,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.primary,
  },
  stepContent: {
    marginBottom: Spacing.xxl,
  },
  otpLabel: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.md,
  },
  phoneNumber: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.base,
    color: Colors.textPrimary,
    marginBottom: Spacing.xl,
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.xl,
  },
  otpInput: {
    width: Platform.OS === 'web' ? 50 : 45,
    height: 56,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
    textAlign: 'center',
    fontSize: FontSize.xl,
    fontFamily: FontFamily.bold,
    color: Colors.textPrimary,
    ...Shadow.sm,
  },
  otpInputActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  resendText: {
    fontFamily: FontFamily.medium,
    fontSize: FontSize.sm,
    color: Colors.primary,
    textAlign: 'center',
  },
  buttonContainer: {
    marginTop: 'auto',
    paddingBottom: Spacing.lg,
  },
});
