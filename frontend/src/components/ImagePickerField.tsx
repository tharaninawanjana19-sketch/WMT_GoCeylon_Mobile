import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { uploadImageToR2, UploadScope } from '../utils/uploadImage';

interface Props {
  /** Upload scope – determines the R2 folder (activities / events / profiles) */
  scope: UploadScope;
  /** Called with the public URL once upload completes */
  onUploaded: (publicUrl: string) => void;
  /** Optional existing image URL for edit mode */
  existingUrl?: string;
  /** Label shown above the picker */
  label?: string;
}

/**
 * Reusable image picker + R2 upload component.
 * Shows preview, loading state, and error handling.
 */
export const ImagePickerField: React.FC<Props> = ({
  scope,
  onUploaded,
  existingUrl,
  label = 'Image',
}) => {
  const [imageUri, setImageUri] = useState<string | null>(existingUrl || null);
  const [uploading, setUploading] = useState(false);

  const pickAndUpload = async () => {
    // Request permissions
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'Camera roll access is required to upload images.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });

    if (result.canceled || !result.assets?.length) return;

    const asset = result.assets[0];
    setImageUri(asset.uri);
    setUploading(true);

    try {
      const publicUrl = await uploadImageToR2(asset.uri, scope);
      onUploaded(publicUrl);
    } catch (err: any) {
      Alert.alert('Upload Failed', err?.message || 'Could not upload the image. Please try again.');
      setImageUri(existingUrl || null);
    } finally {
      setUploading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>

      <TouchableOpacity
        style={styles.pickerArea}
        onPress={pickAndUpload}
        disabled={uploading}
        activeOpacity={0.7}
      >
        {uploading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#0e7c6b" />
            <Text style={styles.loadingText}>Uploading…</Text>
          </View>
        ) : imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.preview} />
        ) : (
          <View style={styles.placeholder}>
            <Text style={styles.placeholderIcon}>📷</Text>
            <Text style={styles.placeholderText}>Tap to select an image</Text>
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 6,
  },
  pickerArea: {
    borderWidth: 1.5,
    borderColor: '#cbd5e1',
    borderStyle: 'dashed',
    borderRadius: 12,
    overflow: 'hidden',
    minHeight: 180,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  loadingContainer: {
    alignItems: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 4,
  },
  preview: {
    width: '100%',
    height: 200,
    resizeMode: 'cover',
  },
  placeholder: {
    alignItems: 'center',
    padding: 24,
  },
  placeholderIcon: {
    fontSize: 36,
    marginBottom: 8,
  },
  placeholderText: {
    fontSize: 14,
    color: '#94a3b8',
  },
});
