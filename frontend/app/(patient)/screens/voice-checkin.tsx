// app/(patient)/screens/voice-checkin.tsx

import React, { useState, useEffect, useCallback, memo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Animated,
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
import { Routes } from '@/constants/routes';

const MOCK_TRANSCRIPT = [
  { speaker: 'amara', text: "Hi Amina! I'm Amara. How are you feeling today?" },
  { speaker: 'user', text: "I've been feeling a bit tired and my feet are swollen." },
  { speaker: 'amara', text: "I'm sorry to hear that. Swelling in the feet can be common in pregnancy. Have you noticed any swelling in your hands or face as well?" },
  { speaker: 'user', text: "A little bit in my hands, yes." },
  { speaker: 'amara', text: "Thank you for sharing that. Any headaches or changes in your vision recently?" },
];

export default function VoiceCheckInScreen() {
  const router = useRouter();
  const [isActive, setIsActive] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [visibleMessages, setVisibleMessages] = useState(1);
  const pulseAnim = new Animated.Value(1);

  useEffect(() => {
    if (!isActive) return;
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.2, duration: 800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      ])
    );
    pulse.start();

    const interval = setInterval(() => {
      setVisibleMessages(v => {
        if (v >= MOCK_TRANSCRIPT.length) {
          clearInterval(interval);
          setIsComplete(true);
          setIsActive(false);
          return v;
        }
        return v + 1;
      });
    }, 2000);

    return () => {
      pulse.stop();
      clearInterval(interval);
    };
  }, [isActive]);

  const handleStart = useCallback(() => setIsActive(true), []);

  const handleEnd = useCallback(() => {
    router.replace(Routes.riskDetail as any);
  }, [router]);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.canGoBack() ? router.back() : router.replace(Routes.checkIn as any)}
          style={styles.backBtn}
        >
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Voice Check-in</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Agent */}
      <View style={styles.agentArea}>
        <Animated.View style={[
          styles.avatarOuter,
          isActive && { transform: [{ scale: pulseAnim }] },
        ]}>
          <View style={styles.avatarInner}>
            <Text style={styles.avatarEmoji}>🌸</Text>
          </View>
        </Animated.View>
        <Text style={styles.agentName}>Amara</Text>
        <Text style={styles.agentRole}>Your AI Health Companion</Text>
        <View style={[
          styles.statusPill,
          { backgroundColor: isActive ? Colors.success + '20' : Colors.border },
        ]}>
          <View style={[
            styles.statusDot,
            { backgroundColor: isActive ? Colors.success : Colors.textMuted },
          ]} />
          <Text style={[
            styles.statusText,
            { color: isActive ? Colors.success : Colors.textMuted },
          ]}>
            {isActive ? 'Listening...' : isComplete ? 'Session complete' : 'Ready'}
          </Text>
        </View>
      </View>

      {/* Transcript */}
      <ScrollView
        style={styles.transcript}
        contentContainerStyle={styles.transcriptContent}
        showsVerticalScrollIndicator={false}
      >
        {MOCK_TRANSCRIPT.slice(0, visibleMessages).map((msg, i) => (
          <View
            key={i}
            style={[
              styles.bubble,
              msg.speaker === 'user' ? styles.bubbleUser : styles.bubbleAmara,
            ]}
          >
            <Text style={[
              styles.bubbleText,
              msg.speaker === 'user' ? styles.bubbleTextUser : styles.bubbleTextAmara,
            ]}>
              {msg.text}
            </Text>
          </View>
        ))}
      </ScrollView>

      {/* Controls */}
      <View style={styles.controls}>
        {!isActive && !isComplete && (
          <Button
            label="🎙  Start Session"
            onPress={handleStart}
            fullWidth
            size="lg"
          />
        )}
        {isActive && (
          <Button
            label="⏹  End Session"
            onPress={handleEnd}
            variant="outline"
            fullWidth
            size="lg"
          />
        )}
        {isComplete && (
          <Button
            label="View My Results →"
            onPress={handleEnd}
            fullWidth
            size="lg"
          />
        )}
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
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  backText: { fontSize: 24, color: Colors.primary },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
  },
  agentArea: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
  },
  avatarOuter: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInner: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEmoji: { fontSize: 40 },
  agentName: {
    fontFamily: FontFamily.display,
    fontSize: FontSize.xl,
    color: Colors.primary,
  },
  agentRole: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
    color: Colors.textMuted,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.pill,
    marginTop: Spacing.xs,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontFamily: FontFamily.medium, fontSize: FontSize.sm },
  transcript: { flex: 1 },
  transcriptContent: {
    padding: Spacing.base,
    gap: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  bubble: {
    maxWidth: '80%',
    borderRadius: Radius.card,
    padding: Spacing.md,
  },
  bubbleAmara: {
    backgroundColor: Colors.primaryLight,
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 4,
  },
  bubbleUser: {
    backgroundColor: Colors.secondary,
    alignSelf: 'flex-end',
    borderBottomRightRadius: 4,
  },
  bubbleText: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.base,
    lineHeight: 22,
  },
  bubbleTextAmara: { color: Colors.primary },
  bubbleTextUser: { color: Colors.surface },
  controls: {
    padding: Spacing.base,
    paddingBottom: Platform.OS === 'web' ? Spacing.xl : Spacing.xxxl,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
});

import { Platform } from 'react-native';