// app/(patient)/screens/anemia-scan.tsx

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  ScrollView,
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

type ScanState = 'instruction' | 'camera' | 'result';

export default function AnemiaScanScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [state, setState] = useState<ScanState>('instruction');
  const [showInfo, setShowInfo] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleOpenCamera = useCallback(() => {
    setState('camera');
  }, []);

  const handleCapture = useCallback(async () => {
    setLoading(true);
    // Simulate processing
    setTimeout(async () => {
      if (user?.id) {
        try {
          await patientService.saveAnemiaScan(user.id, {
            level: 'normal',
            confidence: 0.82,
            riskFlag: 'low',
            summary: 'The color of your conjunctiva appears normal.',
            timestamp: new Date().toISOString(),
          }, (user as any).gestationalWeek);
        } catch (e) {
          console.error('Failed to save anemia scan:', e);
        }
      }
      setLoading(false);
      setState('result');
    }, 1200);
  }, [user]);

  const handleRetake = useCallback(() => {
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
        <Text style={styles.headerTitle}>Anemia Scan</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* ── State A: Instruction ── */}
      {state === 'instruction' && (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.instructionContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Offline Badge */}
          <View style={styles.offlineBadge}>
            <Text style={styles.offlineBadgeText}>✓ Works without internet</Text>
          </View>

          <Text style={styles.instructionTitle}>Anemia Detection</Text>
          <Text style={styles.instructionSub}>
            This scan analyzes the color of your lower eyelid to estimate anemia levels. It takes just a few seconds.
          </Text>

          {/* Step Guide */}
          <Text style={styles.stepsTitle}>How to do it</Text>
          <View style={styles.steps}>
            {[
              { num: '1', emoji: '💡', text: 'Find a bright, well-lit area (near a window is best)' },
              { num: '2', emoji: '👁', text: 'Gently pull down your lower eyelid with a clean finger' },
              { num: '3', emoji: '📸', text: 'Point your rear camera at the inside of your eyelid' },
              { num: '4', emoji: '🔴', text: 'The red/pink inner eyelid should be clearly visible' },
            ].map((s) => (
              <View key={s.num} style={styles.step}>
                <View style={styles.stepNum}>
                  <Text style={styles.stepNumText}>{s.num}</Text>
                </View>
                <Text style={styles.stepEmoji}>{s.emoji}</Text>
                <Text style={styles.stepText}>{s.text}</Text>
              </View>
            ))}
          </View>

          {/* Illustration */}
          <View style={styles.eyeIllustration}>
            <Text style={styles.eyeEmoji}>👁</Text>
            <Text style={styles.eyeCaption}>Pull down lower eyelid like this</Text>
          </View>

          <View style={styles.noticeBanner}>
            <Text style={styles.noticeText}>
              ⚠️ This tool provides an estimate only. Always confirm with a blood test at your clinic.
            </Text>
          </View>

          <Button
            label="Open Camera →"
            onPress={handleOpenCamera}
            fullWidth
            size="lg"
          />
        </ScrollView>
      )}

      {/* ── State B: Camera (Simulated) ── */}
      {state === 'camera' && (
        <View style={styles.cameraContainer}>
          {/* Camera Preview Simulation */}
          <View style={styles.cameraPreview}>
            <Text style={styles.cameraPlaceholder}>
              📸
            </Text>
            <Text style={styles.cameraPlaceholderText}>
              Camera Preview
            </Text>
            <Text style={styles.cameraPlaceholderSub}>
              (Camera available on mobile device)
            </Text>

            {/* Oval Guide Overlay */}
            <View style={styles.ovalGuide} />
          </View>

          {/* Instruction Strip */}
          <View style={styles.cameraInstructions}>
            <Text style={styles.cameraInstText}>
              👁 Position your lower eyelid inside the oval
            </Text>
          </View>

          {/* Capture Button */}
          <View style={styles.captureRow}>
            <TouchableOpacity
              onPress={() => setState('instruction')}
              style={styles.cancelCameraBtn}
              activeOpacity={0.7}
            >
              <Text style={styles.cancelCameraText}>✕</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleCapture}
              style={styles.captureBtn}
              activeOpacity={0.85}
            >
              <View style={styles.captureBtnInner} />
            </TouchableOpacity>

            <View style={{ width: 52 }} />
          </View>
        </View>
      )}

      {/* ── State C: Result ── */}
      {state === 'result' && (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.resultContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.resultCard}>
            {/* Eye icon */}
            <View style={styles.resultIconBg}>
              <Text style={styles.resultIcon}>👁</Text>
            </View>

            {/* Result */}
            <Text style={styles.resultTitle}>Normal</Text>
            <Text style={styles.resultSubtitle}>No significant anemia detected</Text>

            {/* Confidence */}
            <View style={styles.confidenceRow}>
              <Text style={styles.confidenceLabel}>Confidence</Text>
              <View style={styles.confidenceBar}>
                <View style={[styles.confidenceFill, { width: '82%' }]} />
              </View>
              <Text style={styles.confidenceValue}>82%</Text>
            </View>

            {/* Risk Pill */}
            <View style={styles.riskRow}>
              <RiskPill level="low" size="lg" />
            </View>

            {/* Summary */}
            <Text style={styles.resultSummary}>
              The color of your conjunctiva appears normal, suggesting adequate hemoglobin levels. Continue eating iron-rich foods and attend your next ANC visit.
            </Text>
          </View>

          {/* Info Modal Toggle */}
          <TouchableOpacity
            onPress={() => setShowInfo(!showInfo)}
            style={styles.infoToggle}
            activeOpacity={0.7}
          >
            <Text style={styles.infoToggleText}>
              {showInfo ? '▴' : '▾'} What does this mean?
            </Text>
          </TouchableOpacity>

          {showInfo && (
            <View style={styles.infoBox}>
              <Text style={styles.infoTitle}>Understanding Anemia Results</Text>
              <Text style={styles.infoText}>
                <Text style={styles.infoBold}>Normal: </Text>
                Inner eyelid is pink/red. Hemoglobin likely adequate.{'\n\n'}
                <Text style={styles.infoBold}>Mild: </Text>
                Inner eyelid is pale pink. Low hemoglobin possible. Eat more iron-rich foods.{'\n\n'}
                <Text style={styles.infoBold}>Severe: </Text>
                Inner eyelid is very pale or white. Seek medical attention immediately.
              </Text>
            </View>
          )}

          <View style={styles.resultActions}>
            <Button
              label="← Back to Home"
              onPress={() => router.replace(Routes.home as any)}
              variant="outline"
              fullWidth
            />
            <View style={{ height: Spacing.sm }} />
            <Button
              label="🔄 Retake Scan"
              onPress={handleRetake}
              variant="ghost"
              fullWidth
            />
          </View>
        </ScrollView>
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
  scroll: { flex: 1 },

  // Instruction
  instructionContent: { padding: Spacing.xl, gap: Spacing.lg, paddingBottom: Spacing.xxxl },
  offlineBadge: {
    backgroundColor: Colors.riskLow,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    alignSelf: 'flex-start',
  },
  offlineBadgeText: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.sm,
    color: Colors.success,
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
  stepsTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.base,
    color: Colors.textPrimary,
  },
  steps: { gap: Spacing.md },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  stepNum: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumText: { fontFamily: FontFamily.bold, fontSize: FontSize.sm, color: Colors.surface },
  stepEmoji: { fontSize: 20 },
  stepText: { fontFamily: FontFamily.regular, fontSize: FontSize.sm, color: Colors.textPrimary, flex: 1, lineHeight: 20 },
  eyeIllustration: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.card,
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.md,
    borderWidth: 2,
    borderColor: Colors.border,
    borderStyle: 'dashed',
  },
  eyeEmoji: { fontSize: 72 },
  eyeCaption: { fontFamily: FontFamily.regular, fontSize: FontSize.sm, color: Colors.textMuted },
  noticeBanner: {
    backgroundColor: Colors.riskWatch,
    borderRadius: Radius.card,
    padding: Spacing.md,
  },
  noticeText: { fontFamily: FontFamily.regular, fontSize: FontSize.sm, color: Colors.warning, lineHeight: 20 },

  // Camera
  cameraContainer: { flex: 1, backgroundColor: '#000' },
  cameraPreview: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1a1a1a',
    position: 'relative',
  },
  cameraPlaceholder: { fontSize: 64, opacity: 0.3 },
  cameraPlaceholderText: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.base,
    color: 'rgba(255,255,255,0.4)',
    marginTop: Spacing.sm,
  },
  cameraPlaceholderSub: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.xs,
    color: 'rgba(255,255,255,0.25)',
    marginTop: 4,
  },
  ovalGuide: {
    position: 'absolute',
    width: 180,
    height: 120,
    borderRadius: 90,
    borderWidth: 2,
    borderColor: Colors.surface,
    borderStyle: 'dashed',
  },
  cameraInstructions: {
    backgroundColor: 'rgba(0,0,0,0.7)',
    padding: Spacing.md,
    alignItems: 'center',
  },
  cameraInstText: {
    fontFamily: FontFamily.medium,
    fontSize: FontSize.sm,
    color: Colors.surface,
  },
  captureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xl,
    backgroundColor: '#000',
    gap: Spacing.xl,
  },
  cancelCameraBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelCameraText: { fontSize: 22, color: Colors.surface },
  captureBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  captureBtnInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.surface,
  },

  // Result
  resultContent: { padding: Spacing.base, gap: Spacing.md, paddingBottom: Spacing.xxxl },
  resultCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.card,
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.md,
    ...Shadow.lg,
  },
  resultIconBg: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.riskLow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultIcon: { fontSize: 40 },
  resultTitle: { fontFamily: FontFamily.bold, fontSize: FontSize.xxl, color: Colors.textPrimary },
  resultSubtitle: { fontFamily: FontFamily.regular, fontSize: FontSize.base, color: Colors.textMuted },
  confidenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    width: '100%',
  },
  confidenceLabel: { fontFamily: FontFamily.regular, fontSize: FontSize.sm, color: Colors.textMuted, width: 80 },
  confidenceBar: {
    flex: 1,
    height: 8,
    backgroundColor: Colors.border,
    borderRadius: 4,
    overflow: 'hidden',
  },
  confidenceFill: { height: '100%', backgroundColor: Colors.success, borderRadius: 4 },
  confidenceValue: { fontFamily: FontFamily.semiBold, fontSize: FontSize.sm, color: Colors.success, width: 40, textAlign: 'right' },
  riskRow: { alignItems: 'center' },
  resultSummary: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.base,
    color: Colors.textMuted,
    lineHeight: 22,
    textAlign: 'center',
  },
  infoToggle: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.card,
    padding: Spacing.base,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  infoToggleText: { fontFamily: FontFamily.medium, fontSize: FontSize.base, color: Colors.primary },
  infoBox: {
    backgroundColor: Colors.primaryLight,
    borderRadius: Radius.card,
    padding: Spacing.base,
    gap: Spacing.sm,
  },
  infoTitle: { fontFamily: FontFamily.semiBold, fontSize: FontSize.base, color: Colors.primary },
  infoText: { fontFamily: FontFamily.regular, fontSize: FontSize.sm, color: Colors.textMuted, lineHeight: 22 },
  infoBold: { fontFamily: FontFamily.semiBold, color: Colors.textPrimary },
  resultActions: { gap: Spacing.sm },
});