// app/(patient)/screens/edit-profile.tsx

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Colors, FontFamily, FontSize, Spacing, Radius, Shadow } from '@/constants/theme';
import { useAuthStore } from '@/store/authStore';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import Animated, { FadeInDown } from 'react-native-reanimated';

export default function EditProfileScreen() {
  const router = useRouter();
  const { user, updateUser } = useAuthStore();
  
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phoneNumber || '');
  const [loading, setLoading] = useState(false);

  const handleSave = useCallback(() => {
    setLoading(true);
    // Mock update
    setTimeout(() => {
      updateUser({ fullName, phoneNumber: phone });
      setLoading(false);
      router.back();
    }, 1000);
  }, [fullName, phone, updateUser, router]);

  return (
    <View style={styles.container}>
      <ScreenHeader title="Edit Profile" />
      
      <KeyboardAvoidingView 
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.content}>
          <Animated.View entering={FadeInDown.springify()}>
            <View style={styles.avatarSection}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {fullName.charAt(0).toUpperCase() || 'A'}
                </Text>
              </View>
              <TouchableOpacity style={styles.changePhotoBtn}>
                <Text style={styles.changePhotoText}>Change Photo</Text>
              </TouchableOpacity>
            </View>

            <Input
              label="Full Name"
              value={fullName}
              onChangeText={setFullName}
              placeholder="Your full name"
            />
            
            <Input
              label="Phone Number"
              value={phone}
              onChangeText={setPhone}
              placeholder="+234 800 000 0000"
              keyboardType="phone-pad"
            />

            <Button
              label="Save Changes"
              onPress={handleSave}
              loading={loading}
              fullWidth
              style={styles.saveBtn}
            />
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

// Adding TouchableOpacity import since I used it but forgot to include it in the initial thought block
import { TouchableOpacity } from 'react-native';

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.xl },
  avatarSection: { alignItems: 'center', marginBottom: Spacing.xl },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadow.md,
  },
  avatarText: { fontFamily: FontFamily.bold, fontSize: 40, color: Colors.surface },
  changePhotoBtn: { marginTop: Spacing.sm },
  changePhotoText: { fontFamily: FontFamily.medium, fontSize: FontSize.sm, color: Colors.primary },
  saveBtn: { marginTop: Spacing.lg },
});
