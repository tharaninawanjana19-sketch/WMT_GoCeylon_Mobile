import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Image,
  StyleSheet,
} from 'react-native';
import { api } from '../../config/api';
import { ImagePickerField } from '../../components/ImagePickerField';
import { useAppSelector } from '../../redux/hooks';
import { RootState } from '../../redux/store';

/**
 * Edit Profile Image screen.
 * Uploads new avatar to R2, then PATCHes the user profile
 * via the existing update-profile / upload-avatar endpoint.
 */
export const EditProfileImageScreen = ({ navigation }: any) => {
  const user = useAppSelector((state: RootState) => state.auth.user);
  const [avatarUrl, setAvatarUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSave = async () => {
    if (!avatarUrl) {
      Alert.alert('No Image', 'Please select and upload an image first.');
      return;
    }

    setSubmitting(true);
    try {
      // Use the existing update-profile endpoint to set avatar URL
      await api.put('/auth/update-profile', {
        avatar: { url: avatarUrl, publicId: '' },
      });
      Alert.alert('Success', 'Profile image updated!');
      navigation?.goBack?.();
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to update profile image.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>Update Profile Image</Text>

      <View style={styles.currentAvatar}>
        {user && (
          <Text style={styles.userName}>{user.name}</Text>
        )}
      </View>

      <ImagePickerField
        scope="profile"
        label="New Profile Image"
        onUploaded={(url) => setAvatarUrl(url)}
      />

      <TouchableOpacity
        style={[styles.button, submitting && styles.buttonDisabled]}
        onPress={handleSave}
        disabled={submitting}
      >
        {submitting ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Save Profile Image</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 20, paddingBottom: 40 },
  heading: { fontSize: 22, fontWeight: '700', color: '#0f172a', marginBottom: 20 },
  currentAvatar: { alignItems: 'center', marginBottom: 20 },
  userName: { fontSize: 16, color: '#475569', marginTop: 8 },
  button: {
    backgroundColor: '#0e7c6b',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 24,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
