// app/(patient)/screens/chat-checkin.tsx

import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Colors,
  FontFamily,
  FontSize,
  Spacing,
  Radius,
} from '@/constants/theme';
import { Routes } from '@/constants/routes';
import { patientService } from '@/services/patientService';
import { evaluateRisk } from '@/services/riskService';
import * as patientDb from '@/db/patientDb';
import { useAuthStore } from '@/store/authStore';
import { generateLocalId } from '@/utils/local-id';

const QUICK_REPLIES = [
  "I'm feeling well",
  "Mild headache",
  "Swollen feet",
  "Feeling tired",
];

const INITIAL_MESSAGES = [
  {
    id: '1',
    speaker: 'amara',
    text: "Hi! I'm Amara 🌸 How are you feeling today?",
    time: 'Just now',
  },
];

const AUTO_REPLIES: Record<string, string> = {
  default: "Thank you for sharing that. Are you experiencing any headaches or vision changes?",
  "I'm feeling well": "That's wonderful to hear! Any swelling in your hands or feet today?",
  "Mild headache": "I'm sorry you have a headache. How long have you had it, and on a scale of 1-10 how severe is it?",
  "Swollen feet": "Swelling can be common in pregnancy. Is it in both feet? Any swelling in your hands or face?",
  "Feeling tired": "Fatigue is very common. Are you getting enough rest? Any dizziness when you stand up?",
};

export default function ChatCheckInScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const scrollRef = useRef<ScrollView>(null);
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const [messageCount, setMessageCount] = useState(0);
  const [saving, setSaving] = useState(false);

  const sendMessage = useCallback((text: string) => {
    if (!text.trim()) return;

    const userMsg = {
      id: Date.now().toString(),
      speaker: 'user',
      text: text.trim(),
      time: 'Just now',
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    const newCount = messageCount + 1;
    setMessageCount(newCount);

    setTimeout(async () => {
      const reply = AUTO_REPLIES[text.trim()] ?? AUTO_REPLIES.default;

      if (newCount >= 3) {
        setMessages(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          speaker: 'amara',
          text: "Thank you for checking in today. I've updated your risk profile. Tap below to see your results.",
          time: 'Just now',
        }]);

        // Save result
        if (user?.id) {
          try {
            const localId = generateLocalId();
            const lowerText = text.toLowerCase();
            const symptoms = { 
              headache: lowerText.includes('headache'), 
              swelling: lowerText.includes('swelling') || lowerText.includes('swollen'),
              vision_blur: lowerText.includes('vision') || lowerText.includes('blur'),
              bleeding: lowerText.includes('bleed') || lowerText.includes('blood'),
              abdominal_pain: lowerText.includes('pain') || lowerText.includes('stomach'),
              reduced_fetal_movement: lowerText.includes('movement') || lowerText.includes('kick'),
              fever: lowerText.includes('fever') || lowerText.includes('hot'),
              difficulty_breathing: lowerText.includes('breath') || lowerText.includes('chest'),
              fatigue: lowerText.includes('tired') || lowerText.includes('fatigue') || lowerText.includes('weak'),
            };

            const gestWeek = (user as any).gestationalWeek || 20;

            await patientService.submitCheckIn(user.id, {
              localId,
              patientId: user.id,
              type: 'chat',
              summary: 'Completed daily check-in via chat.',
              riskLevel: 'green',
              transcript: messages.map(m => `${m.speaker}: ${m.text}`).join('\n') + `\nuser: ${text.trim()}`,
              symptoms,
              timestamp: new Date().toISOString(),
            }, gestWeek);

            const [bpHistory, anemiaHistory] = await Promise.all([
              patientDb.getBPHistory(user.id, 1),
              patientDb.getAnemiaHistory(user.id, 1),
            ]);

            const riskResult = await evaluateRisk({
              symptoms,
              vitals: bpHistory[0] ? { systolic: bpHistory[0].systolic, diastolic: bpHistory[0].diastolic } : undefined,
              ppg_status: bpHistory[0]?.riskFlag === 'yellow' ? 'Elevated Signal' : 'Normal Signal',
              pallor_status: anemiaHistory[0]?.level === 'severe' ? 'Severe Anaemia' : anemiaHistory[0]?.level === 'mild' ? 'Mild Anaemia' : 'Normal',
              prior_preeclampsia: (user as any)?.priorPreeclampsia ?? false,
              prior_pph: (user as any)?.priorPph ?? false,
              gestational_week: gestWeek,
            });

            if (riskResult) {
              await patientDb.saveRiskStatus(user.id, {
                id: riskResult.id || generateLocalId(),
                level: riskResult.level,
                summary: riskResult.explanation,
                factors: riskResult.trigger_sources || [],
                action_card: riskResult.action_card,
                timestamp: new Date().toISOString(),
                last_updated: new Date().toISOString(),
                monitors: riskResult.monitors
              } as any);

              // Update global store
              const { usePatientStore } = require('@/store/patientStore');
              usePatientStore.getState().setRiskStatus({
                level: riskResult.level === 'red' ? 'act_now' : riskResult.level === 'yellow' ? 'watch' : 'low',
                summary: riskResult.explanation,
                factors: riskResult.trigger_sources || [],
                timestamp: new Date().toISOString(),
                lastUpdated: new Date().toISOString(),
              });
            }
          } catch (e) {
            console.error('Failed to save check-in:', e);
          }
        }
      } else {
        setMessages(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          speaker: 'amara',
          text: reply,
          time: 'Just now',
        }]);
      }

      setTimeout(() => {
        scrollRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }, 1000);

    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [messageCount, user, messages]);

  const isComplete = messageCount >= 3;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.canGoBack() ? router.back() : router.replace(Routes.checkIn as any)}
          style={styles.backBtn}
        >
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Chat Check-in</Text>
          <Text style={styles.headerSub}>with Amara</Text>
        </View>
        <View style={styles.onlineDot} />
      </View>

      {/* Messages */}
      <ScrollView
        ref={scrollRef}
        style={styles.messages}
        contentContainerStyle={styles.messagesContent}
        showsVerticalScrollIndicator={false}
      >
        {messages.map((msg) => (
          <View
            key={msg.id}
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

        {/* Quick Replies */}
        {!isComplete && messages.length <= 2 && (
          <View style={styles.quickReplies}>
            {QUICK_REPLIES.map((qr) => (
              <TouchableOpacity
                key={qr}
                onPress={() => sendMessage(qr)}
                style={styles.quickReply}
                activeOpacity={0.75}
              >
                <Text style={styles.quickReplyText}>{qr}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* View Results CTA */}
        {isComplete && (
          <TouchableOpacity
            onPress={() => router.replace(Routes.riskDetail as any)}
            style={styles.resultsCTA}
            activeOpacity={0.85}
          >
            <Text style={styles.resultsCTAText}>View My Results →</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* Input */}
      {!isComplete && (
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder="Type your response..."
            placeholderTextColor={Colors.textMuted}
            multiline
            onSubmitEditing={() => sendMessage(input)}
          />
          <TouchableOpacity
            onPress={() => sendMessage(input)}
            style={[styles.sendBtn, !input.trim() && styles.sendBtnDisabled]}
            activeOpacity={0.75}
            disabled={!input.trim()}
          >
            <Text style={styles.sendBtnText}>↑</Text>
          </TouchableOpacity>
        </View>
      )}
    </KeyboardAvoidingView>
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
    gap: Spacing.md,
  },
  backBtn: { width: 40, height: 40, justifyContent: 'center' },
  backText: { fontSize: 24, color: Colors.primary },
  headerCenter: { flex: 1 },
  headerTitle: { fontFamily: FontFamily.semiBold, fontSize: FontSize.md, color: Colors.textPrimary },
  headerSub: { fontFamily: FontFamily.regular, fontSize: FontSize.xs, color: Colors.textMuted },
  onlineDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.success },
  messages: { flex: 1 },
  messagesContent: { padding: Spacing.base, gap: Spacing.md, paddingBottom: Spacing.xl },
  bubble: { maxWidth: '80%', borderRadius: Radius.card, padding: Spacing.md },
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
  bubbleText: { fontFamily: FontFamily.regular, fontSize: FontSize.base, lineHeight: 22 },
  bubbleTextAmara: { color: Colors.primary },
  bubbleTextUser: { color: Colors.surface },
  quickReplies: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  quickReply: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  quickReplyText: {
    fontFamily: FontFamily.medium,
    fontSize: FontSize.sm,
    color: Colors.primary,
  },
  resultsCTA: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    padding: Spacing.base,
    alignItems: 'center',
    marginTop: Spacing.md,
  },
  resultsCTAText: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.base,
    color: Colors.surface,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.sm,
    padding: Spacing.base,
    paddingBottom: Platform.OS === 'web' ? Spacing.xl : Spacing.xxxl,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  input: {
    flex: 1,
    backgroundColor: Colors.background,
    borderRadius: Radius.input,
    paddingHorizontal: Spacing.base,
    paddingVertical: Spacing.md,
    fontFamily: FontFamily.regular,
    fontSize: FontSize.base,
    color: Colors.textPrimary,
    maxHeight: 100,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: { backgroundColor: Colors.border },
  sendBtnText: { fontSize: 20, color: Colors.surface, fontFamily: FontFamily.bold },
});