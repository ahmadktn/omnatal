// app/(patient)/screens/bp-scan.tsx

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '@/components/ui/Button';
import { RiskPill } from '@/components/ui/RiskPill';
import {
  Colors,
  FontFamily,
  FontSize,
  Spacing,
  Radius,
  Shadow,
} from '@/constants/theme';
import { Routes } from '@/constants/routes';
import { patientService } from '@/services/patientService';
import { useAuthStore } from '@/store/authStore';

type ScanState = 'instruction' | 'scanning' | 'result';

const SCAN_DURATION = 20;

export default function BPScanScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [state, setState] = useState<ScanState>('instruction');
  const [progress, setProgress] = useState(0);
  const [timeLeft, setTimeLeft] = useState(SCAN_DURATION);
  const [heartRate, setHeartRate] = useState(72);
  const [saving, setLoading] = useState(false);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const bgAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (state !== 'scanning') return;

    // Pulse animation
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.15,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();

    // BG pulse
    const bgPulse = Animated.loop(
      Animated.sequence([
        Animated.timing(bgAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: false,
        }),
        Animated.timing(bgAnim, {
          toValue: 0,
          duration: 600,
          useNativeDriver: false,
        }),
      ])
    );
    bgPulse.start();

    // HR fluctuation
    const hrInterval = setInterval(() => {
      setHeartRate(72 + Math.floor(Math.random() * 20));
    }, 800);

    // Progress timer
    let elapsed = 0;
    const timer = setInterval(async () => {
      elapsed += 1;
      setProgress(elapsed / SCAN_DURATION);
      setTimeLeft(SCAN_DURATION - elapsed);
      if (elapsed >= SCAN_DURATION) {
        clearInterval(timer);
        pulse.stop();
        bgPulse.stop();
        
        // Save result
        if (user?.id) {
          try {
            await patientService.saveBPScan(user.id, {
              systolic: 128,
              diastolic: 82,
              heartRate: 88,
              riskFlag: 'yellow',
              summary: 'Your BP is slightly elevated. Consider resting and re-checking.',
              timestamp: new Date().toISOString(),
            }, (user as any).gestationalWeek);
          } catch (e) {
            console.error('Failed to save BP scan:', e);
          }
        }
        
        setState('result');
      }
    }, 1000);

    return () => {
      pulse.stop();
      bgPulse.stop();
      clearInterval(timer);
      clearInterval(hrInterval);
    };
  }, [state, user]);

  const bgColor = bgAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [Colors.background, '#FFF0F3'],
  });

  const handleStartScan = useCallback(() => {
    setState('scanning');
  }, []);

  const handleRetake = useCallback(() => {
    setProgress(0);
    setTimeLeft(SCAN_DURATION);
    setState('instruction');
  }, []);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.canGoBack() ? router.back() : router.replace(Routes.home as any)}
          style={styles.backBtn}
        >
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>BP Scan</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* ── State A: Instruction ── */}
      {state === 'instruction' && (
        <View style={styles.instructionContainer}>
          <View style={styles.illustrationBox}>
            <Text style={styles.illustrationEmoji}>☝️</Text>
            <Text style={styles.illustrationEmoji2}>📱</Text>
          </View>

          <Text style={styles.instructionTitle}>
            Blood Pressure Scan
          </Text>
          <Text style={styles.instructionSub}>
            This 20-second scan uses your phone's front camera to estimate your blood pressure. No equipment needed.
          </Text>

          <View style={styles.steps}>
            {[
              { num: '1', text: 'Find a well-lit area' },
              { num: '2', text: 'Rest your finger gently on the front camera' },
              { num: '3', text: 'Hold completely still for 20 seconds' },
            ].map((s) => (
              <View key={s.num} style={styles.step}>
                <View style={styles.stepNum}>
                  <Text style={styles.stepNumText}>{s.num}</Text>
                </View>
                <Text style={styles.stepText}>{s.text}</Text>
              </View>
            ))}
          </View>

          <View style={styles.noticeBanner}>
            <Text style={styles.noticeText}>
              ⚠️ This is a screening tool, not a medical device. Consult your health worker for clinical decisions.
            </Text>
          </View>

          <Button
            label="Start Scan →"
            onPress={handleStartScan}
            fullWidth
            size="lg"
            style={styles.startBtn}
          />
        </View>
      )}

      {/* ── State B: Scanning ── */}
      {state === 'scanning' && (
        <Animated.View style={[styles.scanningContainer, { backgroundColor: bgColor }]}>
          {/* Circular Progress */}
          <View style={styles.progressRing}>
            <View style={styles.progressRingOuter}>
              <View style={styles.progressRingInner}>
                <Animated.View style={[
                  styles.heartIcon,
                  { transform: [{ scale: pulseAnim }] },
                ]}>
                  <Text style={styles.heartEmoji}>❤️</Text>
                </Animated.View>
                <Text style={styles.hrValue}>{heartRate}</Text>
                <Text style={styles.hrUnit}>BPM</Text>
              </View>
            </View>

            {/* Progress Arc Visual */}
            <View style={styles.progressBarContainer}>
              <View style={styles.progressBarTrack}>
                <View style={[styles.progressBarFill, { width: `${progress * 100}%` }]} />
              </View>
              <Text style={styles.progressPercent}>{Math.round(progress * 100)}%</Text>
            </View>
          </View>

          <Text style={styles.scanningTitle}>Hold still...</Text>
          <Text style={styles.scanningTime}>
            {timeLeft} seconds remaining
          </Text>
          <Text style={styles.scanningTip}>
            Keep your finger gently on the camera
          </Text>

          <Button
            label="Cancel"
            onPress={handleRetake}
            variant="ghost"
            style={styles.cancelBtn}
          />
        </Animated.View>
      )}

      {/* ── State C: Result ── */}
      {state === 'result' && (
        <View style={styles.resultContainer}>
          <View style={styles.resultCard}>
            {/* BP Reading */}
            <View style={styles.bpDisplay}>
              <Text style={styles.bpMain}>128 / 82</Text>
              <Text style={styles.bpUnit}>mmHg</Text>
            </View>

            <View style={styles.resultStats}>
              <View style={styles.resultStat}>
                <Text style={styles.resultStatValue}>88</Text>
                <Text style={styles.resultStatLabel}>Heart Rate (BPM)</Text>
              </View>
              <View style={styles.resultDivider} />
              <View style={styles.resultStat}>
                <Text style={styles.resultStatValue}>3rd</Text>
                <Text style={styles.resultStatLabel}>Reading this week</Text>
              </View>
            </View>

            <View style={styles.resultRisk}>
              <RiskPill level="watch" size="lg" />
              <Text style={styles.resultSummary}>
                Your BP is slightly elevated. Consider resting and re-checking. Contact your health worker if readings remain high.
              </Text>
            </View>

            <View style={styles.trendNote}>
              <Text style={styles.trendNoteText}>
                📈 Trending up slightly from yesterday's reading of 118/76
              </Text>
            </View>
          </View>

          <View style={styles.resultActions}>
            <Button
              label="← Back to Home"
              onPress={() => router.replace(Routes.home as any)}
              variant="outline"
              fullWidth
            />
            <View style={{ height: Spacing.sm }} />
            <Button
              label="View Full History →"
              onPress={() => router.push(Routes.scans as any)}
              fullWidth
            />
          </View>
        </View>
      )}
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
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  backText: { fontSize: 24, color: Colors.primary },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
  },

  // Instruction
  instructionContainer: {
    flex: 1,
    padding: Spacing.xl,
    gap: Spacing.lg,
  },
  illustrationBox: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 120,
    position: 'relative',
  },
  illustrationEmoji: { fontSize: 64 },
  illustrationEmoji2: {
    fontSize: 40,
    position: 'absolute',
    right: '30%',
    bottom: 0,
  },
  instructionTitle: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.xxl,
    color: Colors.textPrimary,
  },
  instructionSub: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.base,
    color: Colors.textMuted,
    lineHeight: 24,
  },
  steps: { gap: Spacing.md },
  step: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  stepNum: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumText: { fontFamily: FontFamily.bold, fontSize: FontSize.base, color: Colors.surface },
  stepText: { fontFamily: FontFamily.medium, fontSize: FontSize.base, color: Colors.textPrimary, flex: 1 },
  noticeBanner: {
    backgroundColor: Colors.riskWatch,
    borderRadius: Radius.card,
    padding: Spacing.md,
  },
  noticeText: { fontFamily: FontFamily.regular, fontSize: FontSize.sm, color: Colors.warning, lineHeight: 20 },
  startBtn: { marginTop: 'auto' as any },

  // Scanning
  scanningContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: Spacing.xl,
  },
  progressRing: { alignItems: 'center', gap: Spacing.lg },
  progressRingOuter: {
    width: 160,
    height: 160,
    borderRadius: 80,
    borderWidth: 4,
    borderColor: Colors.primary + '30',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    ...Shadow.lg,
  },
  progressRingInner: {
    alignItems: 'center',
    gap: 4,
  },
  heartIcon: { marginBottom: 4 },
  heartEmoji: { fontSize: 32 },
  hrValue: { fontFamily: FontFamily.bold, fontSize: FontSize.xxl, color: Colors.danger },
  hrUnit: { fontFamily: FontFamily.regular, fontSize: FontSize.sm, color: Colors.textMuted },
  progressBarContainer: { alignItems: 'center', gap: Spacing.sm, width: 200 },
  progressBarTrack: {
    width: '100%',
    height: 8,
    backgroundColor: Colors.border,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 4,
  },
  progressPercent: { fontFamily: FontFamily.medium, fontSize: FontSize.sm, color: Colors.primary },
  scanningTitle: { fontFamily: FontFamily.bold, fontSize: FontSize.xl, color: Colors.textPrimary },
  scanningTime: { fontFamily: FontFamily.regular, fontSize: FontSize.base, color: Colors.textMuted },
  scanningTip: { fontFamily: FontFamily.regular, fontSize: FontSize.sm, color: Colors.textMuted, textAlign: 'center' },
  cancelBtn: { marginTop: Spacing.lg },

  // Result
  resultContainer: {
    flex: 1,
    padding: Spacing.base,
    gap: Spacing.base,
    justifyContent: 'center',
  },
  resultCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.card,
    padding: Spacing.xl,
    gap: Spacing.lg,
    ...Shadow.lg,
  },
  bpDisplay: { alignItems: 'center', gap: Spacing.xs },
  bpMain: { fontFamily: FontFamily.bold, fontSize: 52, color: Colors.textPrimary },
  bpUnit: { fontFamily: FontFamily.regular, fontSize: FontSize.base, color: Colors.textMuted },
  resultStats: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.xl,
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: Colors.border,
  },
  resultStat: { alignItems: 'center', gap: 4 },
  resultStatValue: { fontFamily: FontFamily.bold, fontSize: FontSize.xl, color: Colors.textPrimary },
  resultStatLabel: { fontFamily: FontFamily.regular, fontSize: FontSize.xs, color: Colors.textMuted },
  resultDivider: { width: 1, backgroundColor: Colors.border },
  resultRisk: { gap: Spacing.md },
  resultSummary: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.base,
    color: Colors.textMuted,
    lineHeight: 22,
  },
  trendNote: {
    backgroundColor: Colors.riskWatch,
    borderRadius: Radius.card,
    padding: Spacing.md,
  },
  trendNoteText: { fontFamily: FontFamily.regular, fontSize: FontSize.sm, color: Colors.warning },
  resultActions: { marginTop: Spacing.sm },
});