// src/components/EmergencyAlertBanner.tsx - DAY 6: UI Implementation
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

export const EmergencyAlertBanner = ({ message, onCall }: { message: string, onCall: () => void }) => {
  return (
    <View style={styles.banner}>
      <Text style={styles.title}>🚨 EMERGENCY ALERT 🚨</Text>
      <Text style={styles.text}>{message}</Text>
      <TouchableOpacity style={styles.button} onPress={onCall}>
        <Text style={styles.buttonText}>Call Health Worker Now</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  banner: { backgroundColor: '#ff0000', padding: 20, borderRadius: 10, margin: 10 },
  title: { color: '#fff', fontSize: 20, fontWeight: 'bold', textAlign: 'center' },
  text: { color: '#fff', fontSize: 16, marginTop: 10, textAlign: 'center' },
  button: { backgroundColor: '#fff', padding: 10, marginTop: 15, borderRadius: 5 },
  buttonText: { color: '#ff0000', fontWeight: 'bold', textAlign: 'center' }
});