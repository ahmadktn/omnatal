// app/(patient)/screens/voice-checkin.tsx

import React, { useState, useEffect, useCallback } from 'react';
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
import {
  Colors,
  FontFamily,
  FontSize,
  Spacing,
  Radius,
  Shadow,
} from '@/constants/theme';
import { Routes } from '@/constants/routes';
import { voiceService } from '@/services/voiceService';
import { useAuthStore } from '@/store/authStore';
import { ChevronLeft, Mic, Square } from 'lucide-react-native';
import { Waveform } from '@/components/ui/Waveform';

let RTCPeerConnection: any;
let mediaDevices: any;
let RTCView: any;
let MediaStream: any;

if (Platform.OS !== 'web') {
  const webrtc = require('react-native-webrtc');
  RTCPeerConnection = webrtc.RTCPeerConnection;
  mediaDevices = webrtc.mediaDevices;
  RTCView = webrtc.RTCView;
  MediaStream = webrtc.MediaStream;
} else {
  RTCPeerConnection = window.RTCPeerConnection || (window as any).webkitRTCPeerConnection;
  mediaDevices = navigator.mediaDevices;
  MediaStream = window.MediaStream;
  RTCView = ({ stream, style }: any) => {
    return (
      <audio
        ref={(ref) => {
          if (ref && stream) {
            ref.srcObject = stream;
          }
        }}
        autoPlay
        style={style as any}
      />
    );
  };
}

export default function VoiceCheckInScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  
  const [isActive, setIsActive] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [statusText, setStatusText] = useState('Ready');
  const [errorMsg, setErrorMsg] = useState('');
  const [sessionId, setSessionId] = useState<string | null>(null);
  
  const [pc, setPc] = useState<any>(null);
  const [remoteStream, setRemoteStream] = useState<any>(null);
  const [localStream, setLocalStream] = useState<any>(null);
  
  const pulseAnim = React.useRef(new Animated.Value(1)).current;

  // Pulse animation when active
  useEffect(() => {
    if (!isActive) return;
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.2, duration: 800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      ])
    );
    pulse.start();

    return () => pulse.stop();
  }, [isActive, pulseAnim]);

  const endCall = useCallback(() => {
    if (localStream) {
      localStream.getTracks().forEach((t: any) => t.stop());
      setLocalStream(null);
    }
    if (pc) {
      pc.close();
      setPc(null);
    }
    setRemoteStream(null);
    setIsActive(false);
    setIsComplete(true);
    setStatusText('Session complete');
  }, [localStream, pc]);

  const handleStart = async () => {
    setIsActive(true);
    setErrorMsg('');
    setStatusText('Connecting to Aethex AI...');

    try {
      // 1. Get session from our backend proxy
      const session = await voiceService.connect();
      setSessionId(session.session_id);
      
      // 2. Build PeerConnection with ICE config
      const peerConn = new RTCPeerConnection(session.ice_config);
      setPc(peerConn);

      peerConn.addEventListener('connectionstatechange', () => {
        if (peerConn.connectionState === 'connected') {
          setStatusText('Listening...');
        } else if (['failed', 'closed', 'disconnected'].includes(peerConn.connectionState)) {
          endCall();
        }
      });

      peerConn.addEventListener('track', (event: any) => {
        if (event.streams && event.streams[0]) {
          setRemoteStream(event.streams[0]);
        }
      });

      // 3. Get User Mic
      const stream = await mediaDevices.getUserMedia({ audio: true, video: false });
      setLocalStream(stream);
      stream.getTracks().forEach((t: any) => peerConn.addTrack(t, stream));

      // 4. Create Offer
      const offer = await peerConn.createOffer({});
      await peerConn.setLocalDescription(offer);

      // Wait for ICE gathering
      if (peerConn.iceGatheringState !== 'complete') {
        await new Promise<void>((resolve, reject) => {
          const timeout = setTimeout(() => reject(new Error('ICE gathering timed out')), 10000);
          peerConn.addEventListener('icegatheringstatechange', () => {
            if (peerConn.iceGatheringState === 'complete') {
              clearTimeout(timeout);
              resolve();
            }
          });
        });
      }

      // 5. Send Offer to Aethex via Proxy
      const { sdp, type } = peerConn.localDescription;
      const answer = await voiceService.sendOffer(session.session_id, sdp, type);
      
      // Set Remote Description
      await peerConn.setRemoteDescription(answer);

    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to connect');
      setStatusText('Error');
      endCall();
    }
  };

  const handleEndAndProceed = async () => {
    endCall();
    if (sessionId && user) {
      try {
        setStatusText('Saving results...');
        // generate a local UUID for the checkin
        const localId = crypto.randomUUID ? crypto.randomUUID() : '123e4567-e89b-12d3-a456-426614174000'; // fallback
        await voiceService.finalize(sessionId, user.id, localId);
      } catch (err) {
        console.error('Failed to finalize voice checkin', err);
      }
    }
    router.replace(Routes.riskDetail as any);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.canGoBack() ? router.back() : router.replace(Routes.checkIn as any)}
          style={styles.backBtn}
        >
          <ChevronLeft size={24} color={Colors.primary} strokeWidth={2.5} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>AI Voice Check-in</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Main Agent Area */}
      <View style={styles.agentArea}>
        <Animated.View style={[
          styles.avatarOuter,
          isActive && { transform: [{ scale: pulseAnim }] },
        ]}>
          <View style={styles.avatarInner}>
            <Mic size={44} color={Colors.surface} />
          </View>
        </Animated.View>
        
        <Text style={styles.agentName}>Omnatal Agent</Text>
        <Text style={styles.agentRole}>Powered by Aethex Voice AI</Text>
        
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
            {statusText}
          </Text>
        </View>

        {/* Waveform shown when active */}
        {isActive && (
          <View style={styles.waveformRow}>
            <Waveform isActive={isActive} color={Colors.primary} barCount={9} />
          </View>
        )}

        {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

        {/* Hidden RTCView to play the remote audio stream */}
        {remoteStream && (
          Platform.OS === 'web' ? (
            <RTCView stream={remoteStream} style={{ width: 0, height: 0 }} />
          ) : (
            <RTCView 
              streamURL={(remoteStream as MediaStream).toURL()} 
              style={{ width: 0, height: 0 }} 
            />
          )
        )}
      </View>

      <View style={{ flex: 1 }} />

      {/* Controls */}
      <View style={styles.controls}>
        {!isActive && !isComplete && (
          <Button
            label="Start Session"
            icon={<Mic size={18} color={Colors.surface} />}
            onPress={handleStart}
            fullWidth
            size="lg"
          />
        )}
        {isActive && (
          <Button
            label="End Session"
            icon={<Square size={18} color={Colors.primary} />}
            onPress={endCall}
            variant="outline"
            fullWidth
            size="lg"
          />
        )}
        {isComplete && (
          <Button
            label="View My Results →"
            onPress={handleEndAndProceed}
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
  agentArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xl,
    gap: Spacing.md,
  },
  avatarOuter: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInner: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  agentName: {
    fontFamily: FontFamily.display,
    fontSize: FontSize.xxl,
    color: Colors.primary,
    marginTop: Spacing.md,
  },
  agentRole: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.base,
    color: Colors.textMuted,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    marginTop: Spacing.md,
  },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  statusText: { fontFamily: FontFamily.medium, fontSize: FontSize.base },
  errorText: {
    color: Colors.danger,
    marginTop: Spacing.md,
    fontFamily: FontFamily.regular,
    textAlign: 'center',
    paddingHorizontal: Spacing.lg,
  },
  waveformRow: {
    marginTop: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controls: {
    padding: Spacing.lg,
    paddingBottom: Platform.OS === 'web' ? Spacing.xl : Spacing.xxxl,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
});