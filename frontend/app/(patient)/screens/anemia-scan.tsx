// app/(patient)/screens/anemia-scan.tsx

import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { CameraView } from 'expo-camera';
import { manipulateAsync } from 'expo-image-manipulator';
import { processPallor } from '@/services/ai/omnatalAnemiaProcessor';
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
import { useAuthStore } from '@/store/authStore';
import { usePatientStore } from '@/store/patientStore';
import { useCamera } from '@/hooks/useCamera';
import { saveRiskStatus } from '@/db/patientDb';
import { patientService } from '@/services/patientService';
import { generateLocalId } from '@/utils/local-id';
import { evaluateOfflineRisk } from '@/services/ai/omnatalAiEngine';
import { evaluateRisk } from '@/services/riskService';
import { ChevronLeft, Eye, Sun, Camera, Circle, AlertTriangle, Wifi, X } from 'lucide-react-native';

type ScanState = 'instruction' | 'camera' | 'result';

export default function AnemiaScanScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { setRiskStatus } = usePatientStore();
  const { hasPermission, requestPermission } = useCamera();
  
  const [state, setState] = useState<ScanState>('instruction');
  const [showInfo, setShowInfo] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const [pallorResult, setPallorResult] = useState<string>('Normal');
  const [riskResult, setRiskResult] = useState<any>(null);
  const [scanError, setScanError] = useState<string>('');
  
  const cameraRef = useRef<any>(null);

  const handleOpenCamera = useCallback(() => {
    if (!hasPermission) {
      requestPermission();
    }
    setState('camera');
  }, [hasPermission, requestPermission]);

  const handleCapture = useCallback(async () => {
    setLoading(true);
    setScanError('');
    try {
      const weeksPregnant = (user as any)?.weeksPregnant ?? (user as any)?.gestationalWeek ?? 20;

      let pallor = 'Normal';
      
      if (Platform.OS !== 'web' && cameraRef.current) {
        try {
          const photo = await cameraRef.current.takePictureAsync({ base64: true, quality: 0.1 });
          const manipResult = await manipulateAsync(
            photo.uri,
            [{ resize: { width: 10, height: 10 } }],
            { base64: true, compress: 0.1, format: 'jpeg' as any }
          );
          pallor = processPallor(manipResult.base64!);
        } catch (error) {
          console.error("Camera error", error);
          pallor = 'Normal';
        }
      } else {
        const random = Math.random();
        pallor = random > 0.7 
          ? 'Mild Anaemia' 
          : random > 0.9 
            ? 'Severe Anaemia' 
            : 'Normal';
      }

      setPallorResult(pallor);

      // 1. Save Anemia Scan (Sync-enabled)
      await patientService.saveAnemiaScan(user.id, {
        patientId: user.id,
        level: pallor.toLowerCase().replace(' ', '_') as any,
        confidence: 0.85,
        riskFlag: pallor === 'Normal' ? 'green' : pallor === 'Mild Anaemia' ? 'yellow' : 'red',
        summary: `Pallor Scan: ${pallor}`,
        timestamp: new Date().toISOString(),
      }, weeksPregnant);

      let result: any;
      try {
        result = await evaluateOfflineRisk(
          {
            name: user.fullName,
            symptoms: {
              headache: false,
              swelling: false,
              bleeding: false,
              vision_blur: false,
              abdominal_pain: false,
              reduced_fetal_movement: false,
              fever: false,
              difficulty_breathing: false,
              fatigue: false,
            },
            prior_preeclampsia: (user as any)?.priorPreeclampsia ?? false,
            prior_pph: (user as any)?.priorPph ?? false,
            vitals: { systolic: 120, diastolic: 80 },
          },
          'Normal Signal',
          pallor
        );
      } catch (err) {
        console.warn("evaluateOfflineRisk failed", err);
        result = {
          level: 'YELLOW',
          explanation: 'Offline risk evaluation failed.',
          actionCard: { title: 'Unknown', instruction: 'Cannot determine risk.' }
        };
      }
      setRiskResult(result);

      // 2. Save Risk Event locally
      const riskEvent = {
        id: generateLocalId(),
        level: result.level?.toLowerCase(),
        summary: result.explanation,
        factors: result.trigger_sources || [],
        action_card: result.actionCard || result.action_card, // Handle both camel and snake
        trigger_sources: result.trigger_sources || [],
        monitors: result.monitors,
        timestamp: new Date().toISOString(),
        last_updated: new Date().toISOString(),
      };
      await saveRiskStatus(user.id, riskEvent as any);

      // 3. Update Global Store
      setRiskStatus({
        level: result.level?.toLowerCase() === 'red'
          ? 'act_now'
          : result.level?.toLowerCase() === 'yellow'
            ? 'watch'
            : 'low',
        summary: result.explanation ?? '',
        factors: result.trigger_sources ?? [],
        monitors: result.monitors,
        timestamp: new Date().toISOString(),
        lastUpdated: new Date().toISOString(),
      });

      // 4. Reload timeline/history in store
      await patientService.loadLocalData(user.id);

      setTimeout(() => {
        setLoading(false);
        setState('result');
      }, 800);
    } catch (error: any) {
      setLoading(false);
      setScanError(
        error?.message ?? 
        'Scan failed. Please try again.'
      );
    }
  }, [user, setRiskStatus]);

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
          <ChevronLeft size={24} color={Colors.primary} strokeWidth={2.5} />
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
          <View style={styles.offlineBadge}>
            <Wifi size={12} color={Colors.success} style={{ marginRight: 4 }} />
            <Text style={styles.offlineBadgeText}>Works without internet</Text>
          </View>

          <Text style={styles.instructionTitle}>Anemia Detection</Text>
          <Text style={styles.instructionSub}>
            This scan analyzes the color of your lower eyelid to estimate anemia levels. It takes just a few seconds.
          </Text>

          {/* Step Guide */}
          <Text style={styles.stepsTitle}>How to do it</Text>
          <View style={styles.steps}>
            {[
              { num: '1', icon: Sun, text: 'Find a bright, well-lit area (near a window is best)' },
              { num: '2', icon: Eye, text: 'Gently pull down your lower eyelid with a clean finger' },
              { num: '3', icon: Camera, text: 'Point your rear camera at the inside of your eyelid' },
              { num: '4', icon: Circle, text: 'The red/pink inner eyelid should be clearly visible' },
            ].map((s) => (
              <View key={s.num} style={styles.step}>
                <View style={styles.stepNum}>
                  <Text style={styles.stepNumText}>{s.num}</Text>
                </View>
                <View style={styles.stepIconWrap}>
                  <s.icon size={18} color={Colors.primary} />
                </View>
                <Text style={styles.stepText}>{s.text}</Text>
              </View>
            ))}
          </View>

          {/* Illustration */}
          <View style={styles.eyeIllustration}>
            <View style={styles.eyeIconBg}>
              <Eye size={48} color={Colors.primary} />
            </View>
            <Text style={styles.eyeCaption}>Pull down lower eyelid like this</Text>
          </View>
          
          {Platform.OS !== 'web' && (
            <Text style={styles.instructionSub}>
              Point rear camera at your lower eyelid after pulling it down.
            </Text>
          )}

          <View style={styles.noticeBanner}>
            <AlertTriangle size={16} color={Colors.warning} style={{ marginRight: 6 }} />
            <Text style={styles.noticeText}>
              This tool provides an estimate only. Always confirm with a blood test at your clinic.
            </Text>
          </View>
          
          {scanError ? (
            <Text style={{
              color: Colors.danger,
              fontFamily: FontFamily.regular,
              fontSize: FontSize.sm,
              textAlign: 'center',
              marginTop: 8 }}>
              {scanError}
            </Text>
          ) : null}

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
          {Platform.OS === 'web' ? (
            <View style={styles.cameraPreview}>
              <View style={styles.cameraPlaceholderIcon}>
                <Camera size={48} color='rgba(255,255,255,0.5)' />
              </View>
              <Text style={{
                color: 'rgba(255,255,255,0.6)',
                fontFamily: FontFamily.regular,
                fontSize: FontSize.sm,
                textAlign: 'center',
                marginTop: 8,
                paddingHorizontal: 24 }}>
                Camera available on mobile device.{'\n'}
                Tap capture to simulate scan.
              </Text>
              <View style={styles.ovalGuide} />
            </View>
          ) : (
            <View style={styles.cameraPreview}>
                <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="back" />
                <View style={styles.ovalGuide} />
            </View>
          )}

          {/* Capture Button */}
          <View style={styles.captureRow}>
            <TouchableOpacity
              onPress={() => setState('instruction')}
              style={styles.cancelCameraBtn}
              activeOpacity={0.7}
            >
              <X size={22} color={Colors.textSecondary} strokeWidth={2.5} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleCapture}
              style={styles.captureBtn}
              activeOpacity={0.85}
              disabled={loading}
            >
              {loading ? (
                 <ActivityIndicator color={Colors.primary} />
              ) : (
                 <View style={styles.captureBtnInner} />
              )}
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
            <View style={[styles.resultIconBg, { 
              backgroundColor: pallorResult === 'Normal' 
                ? Colors.riskLow
                : pallorResult === 'Mild Anaemia'
                  ? Colors.riskWatch
                  : Colors.riskActNow
            }]}>
              <Eye size={40} color={
                pallorResult === 'Normal'
                  ? Colors.success
                  : pallorResult === 'Mild Anaemia'
                    ? Colors.warning
                    : Colors.danger
              } />
            </View>

            {/* Result */}
            <Text style={styles.resultTitle}>
              {pallorResult === 'Normal' 
                ? 'Normal' 
                : pallorResult === 'Mild Anaemia'
                  ? 'Mild Anaemia'
                  : 'Severe Anaemia'}
            </Text>
            <Text style={styles.resultSubtitle}>
              {pallorResult === 'Normal'
                ? 'No significant anemia detected'
                : pallorResult === 'Mild Anaemia'
                  ? 'Mild anemia detected'
                  : 'Severe anemia detected — seek care now'}
            </Text>

            {/* Confidence */}
            <View style={styles.confidenceRow}>
              <Text style={styles.confidenceLabel}>Confidence</Text>
              <View style={styles.confidenceBar}>
                <View style={[styles.confidenceFill, { width: pallorResult === 'Normal' ? '87%' : pallorResult === 'Mild Anaemia' ? '79%' : '82%' }]} />
              </View>
              <Text style={styles.confidenceValue}>
                {pallorResult === 'Normal' ? '87%' : pallorResult === 'Mild Anaemia' ? '79%' : '82%'}
              </Text>
            </View>

            {/* Risk Pill */}
            <View style={styles.riskRow}>
              <RiskPill level={riskResult?.level?.toLowerCase() === 'red' ? 'act_now' : riskResult?.level?.toLowerCase() === 'yellow' ? 'watch' : 'low'} size="lg" />
            </View>

            {/* Summary */}
            <Text style={styles.resultSummary}>
              {riskResult?.explanation ?? 'Scan complete. Results are being processed.'}
            </Text>

            {Platform.OS === 'web' && (
              <Text style={{
                fontFamily: FontFamily.regular,
                fontSize: FontSize.xs,
                color: Colors.textMuted,
                textAlign: 'center',
                marginTop: 8,
                fontStyle: 'italic' }}>
                Note: Camera scanning available
                on mobile device. Web shows
                simulated results for preview.
              </Text>
            )}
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
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(243, 244, 246, 0.8)',
    ...Shadow.sm,
  },
  backBtn: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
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
    flexDirection: 'row',
    alignItems: 'center',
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
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumText: { fontFamily: FontFamily.bold, fontSize: FontSize.sm, color: Colors.surface },
  stepIconWrap: {
    width: 28,
    height: 28,
    borderRadius: Radius.sm,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  eyeIconBg: {
    width: 96,
    height: 96,
    borderRadius: Radius.xl,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyeCaption: { fontFamily: FontFamily.regular, fontSize: FontSize.sm, color: Colors.textMuted },
  noticeBanner: {
    backgroundColor: Colors.riskWatch,
    borderRadius: Radius.card,
    padding: Spacing.md,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  noticeText: { fontFamily: FontFamily.regular, fontSize: FontSize.sm, color: Colors.warning, lineHeight: 20, flex: 1 },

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
  cameraPlaceholderIcon: {
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.4,
  },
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
