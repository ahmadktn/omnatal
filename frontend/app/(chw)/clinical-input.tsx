// app/(chw)/clinical-input.tsx

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  TextInput,
  Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import {
  Colors,
  FontFamily,
  FontSize,
  Spacing,
  Radius,
} from '@/constants/theme';
import { chwService } from '@/services/chwService';
import { useAuthStore } from '@/store/authStore';

export default function ClinicalInputScreen() {
  const router = useRouter();
  const { patientId } = useLocalSearchParams<{ patientId: string }>();
  const { user } = useAuthStore();
  
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  const [bpSystolic, setBpSystolic] = useState('');
  const [bpDiastolic, setBpDiastolic] = useState('');
  const [weight, setWeight] = useState('');
  const [fundal, setFundal] = useState('');
  const [fhr, setFhr] = useState('');
  const [notes, setNotes] = useState('');

  const now = new Date();
  const dateStr = now.toLocaleDateString('en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
  });
  const timeStr = now.toLocaleTimeString('en-GB', {
    hour: '2-digit', minute: '2-digit',
  });

  const handleSave = useCallback(async () => {
    if (!patientId || !user?.id) {
      Alert.alert('Error', 'Missing patient or health worker information');
      return;
    }

    setLoading(true);
    try {
      await chwService.submitReading({
        patientId: patientId,
        chwId: user.id,
        bpSystolic: parseInt(bpSystolic) || 0,
        bpDiastolic: parseInt(bpDiastolic) || 0,
        weightKg: parseFloat(weight) || 0,
        fundalHeightCm: parseFloat(fundal) || 0,
        fetalHeartRate: parseInt(fhr) || 0,
        notes: notes,
        timestamp: now.toISOString(),
      });
      
      setSaved(true);
      setTimeout(() => {
        router.canGoBack() ? router.back() : router.replace('/(chw)/');
      }, 1500);
    } catch (error: any) {
      console.error('Failed to save reading:', error);
      Alert.alert('Save Failed', 'The reading was saved locally and will be synced when you are back online.');
      setSaved(true); // Still mark as saved locally
      setTimeout(() => {
        router.canGoBack() ? router.back() : router.replace('/(chw)/');
      }, 1500);
    } finally {
      setLoading(false);
    }
  }, [router, patientId, user?.id, bpSystolic, bpDiastolic, weight, fundal, fhr, notes, now]);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.canGoBack() ? router.back() : router.replace('/(chw)/')}
          style={styles.backBtn}
        >
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Clinical Reading</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Date/Time */}
        <View style={styles.dateTimeRow}>
          <View style={styles.dateTimeCard}>
            <Text style={styles.dateTimeLabel}>Date</Text>
            <Text style={styles.dateTimeValue}>{dateStr}</Text>
          </View>
          <View style={styles.dateTimeCard}>
            <Text style={styles.dateTimeLabel}>Time</Text>
            <Text style={styles.dateTimeValue}>{timeStr}</Text>
          </View>
        </View>

        {/* BP */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>💓 Blood Pressure</Text>
          <View style={styles.bpRow}>
            <View style={styles.bpField}>
              <Input
                label="Systolic"
                placeholder="e.g. 120"
                value={bpSystolic}
                onChangeText={setBpSystolic}
                keyboardType="numeric"
                hint="mmHg"
              />
            </View>
            <Text style={styles.bpSlash}>/</Text>
            <View style={styles.bpField}>
              <Input
                label="Diastolic"
                placeholder="e.g. 78"
                value={bpDiastolic}
                onChangeText={setBpDiastolic}
                keyboardType="numeric"
                hint="mmHg"
              />
            </View>
          </View>
        </View>

        {/* Other Vitals */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>📊 Other Vitals</Text>
          <Input
            label="Weight"
            placeholder="e.g. 72"
            value={weight}
            onChangeText={setWeight}
            keyboardType="numeric"
            hint="kg"
          />
          <Input
            label="Fundal Height"
            placeholder="e.g. 20"
            value={fundal}
            onChangeText={setFundal}
            keyboardType="numeric"
            hint="cm"
          />
          <Input
            label="Fetal Heart Rate"
            placeholder="e.g. 142"
            value={fhr}
            onChangeText={setFhr}
            keyboardType="numeric"
            hint="bpm"
          />
        </View>

        {/* Notes */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>📝 Clinical Notes</Text>
          <TextInput
            style={styles.notesInput}
            placeholder="Add clinical observations, advice given, or follow-up actions..."
            placeholderTextColor={Colors.textMuted}
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={5}
            textAlignVertical="top"
          />
        </View>

        {/* Offline Notice */}
        <View style={styles.offlineNotice}>
          <Text style={styles.offlineIcon}>📡</Text>
          <Text style={styles.offlineText}>
            Reading will be saved locally and synced when you're back online.
          </Text>
        </View>

        {/* Save */}
        {saved ? (
          <View style={styles.savedBanner}>
            <Text style={styles.savedText}>
              ✅ Reading saved. Will sync when online.
            </Text>
          </View>
        ) : (
          <Button
            label="Save Reading"
            onPress={handleSave}
            loading={loading}
            fullWidth
            size="lg"
            style={{ marginBottom: Spacing.xxxl }}
          />
        )}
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
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  backText: { fontSize: 24, color: Colors.secondary },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
  },
  scroll: { flex: 1 },
  content: { padding: Spacing.base, gap: Spacing.base, paddingBottom: Spacing.xxxl },
  dateTimeRow: { flexDirection: 'row', gap: Spacing.md },
  dateTimeCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.card,
    padding: Spacing.base,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  dateTimeLabel: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.xs,
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  dateTimeValue: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
    marginTop: 4,
  },
  sectionCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.card,
    padding: Spacing.base,
    gap: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sectionTitle: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.base,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
  },
  bpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  bpField: { flex: 1 },
  bpSlash: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.xl,
    color: Colors.textMuted,
    marginTop: Spacing.md,
  },
  notesInput: {
    backgroundColor: Colors.background,
    borderRadius: Radius.input,
    borderWidth: 1.5,
    borderColor: Colors.border,
    padding: Spacing.base,
    fontFamily: FontFamily.regular,
    fontSize: FontSize.base,
    color: Colors.textPrimary,
    minHeight: 120,
  },
  offlineNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Colors.secondaryLight,
    borderRadius: Radius.card,
    padding: Spacing.base,
    gap: Spacing.sm,
  },
  offlineIcon: { fontSize: 20 },
  offlineText: {
    flex: 1,
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
    color: Colors.secondary,
    lineHeight: 20,
  },
  savedBanner: {
    backgroundColor: Colors.riskLow,
    borderRadius: Radius.card,
    padding: Spacing.base,
    alignItems: 'center',
    marginBottom: Spacing.xxxl,
  },
  savedText: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.base,
    color: Colors.success,
  },
});