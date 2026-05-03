import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { api } from '../../config/api';
import { ImagePickerField } from '../../components/ImagePickerField';

/**
 * Create Activity screen with R2 image upload integration.
 * The image is uploaded directly to R2; the returned publicUrl is sent
 * as coverImage.url in the normal create-activity API payload.
 */
export const CreateActivityScreen = ({ navigation }: any) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!title.trim() || !description.trim()) {
      Alert.alert('Validation', 'Title and description are required.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/activities', {
        title,
        description,
        coverImage: { url: imageUrl },
        // Add other required fields as needed
        activityType: 'cultural',
        category: undefined, // set from a picker in full implementation
        location: { coordinates: [80.2707, 6.0535] },
        pricing: { basePrice: 0 },
        duration: { value: 1, unit: 'hours' },
      });
      Alert.alert('Success', 'Activity created!');
      navigation?.goBack?.();
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to create activity.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>Create Activity</Text>

      <ImagePickerField
        scope="activity"
        label="Cover Image"
        onUploaded={(url) => setImageUrl(url)}
      />

      <Text style={styles.label}>Title</Text>
      <TextInput
        style={styles.input}
        placeholder="Activity title"
        value={title}
        onChangeText={setTitle}
        placeholderTextColor="#94a3b8"
      />

      <Text style={styles.label}>Description</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        placeholder="Describe the activity…"
        value={description}
        onChangeText={setDescription}
        multiline
        numberOfLines={4}
        placeholderTextColor="#94a3b8"
      />

      <TouchableOpacity
        style={[styles.button, submitting && styles.buttonDisabled]}
        onPress={handleSubmit}
        disabled={submitting}
      >
        {submitting ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Create Activity</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
};

/**
 * Edit Activity screen – loads existing data and allows image replacement.
 */
export const EditActivityScreen = ({ route, navigation }: any) => {
  const activity = route?.params?.activity;
  const [title, setTitle] = useState(activity?.title || '');
  const [description, setDescription] = useState(activity?.description || '');
  const [imageUrl, setImageUrl] = useState(activity?.coverImage?.url || '');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!activity?._id) return;
    setSubmitting(true);
    try {
      await api.put(`/activities/${activity._id}`, {
        title,
        description,
        coverImage: { url: imageUrl },
      });
      Alert.alert('Success', 'Activity updated!');
      navigation?.goBack?.();
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to update activity.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>Edit Activity</Text>

      <ImagePickerField
        scope="activity"
        label="Cover Image"
        existingUrl={activity?.coverImage?.url}
        onUploaded={(url) => setImageUrl(url)}
      />

      <Text style={styles.label}>Title</Text>
      <TextInput
        style={styles.input}
        value={title}
        onChangeText={setTitle}
        placeholderTextColor="#94a3b8"
      />

      <Text style={styles.label}>Description</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        value={description}
        onChangeText={setDescription}
        multiline
        numberOfLines={4}
        placeholderTextColor="#94a3b8"
      />

      <TouchableOpacity
        style={[styles.button, submitting && styles.buttonDisabled]}
        onPress={handleSubmit}
        disabled={submitting}
      >
        {submitting ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Save Changes</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 20, paddingBottom: 40 },
  heading: { fontSize: 22, fontWeight: '700', color: '#0f172a', marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '600', color: '#334155', marginBottom: 6, marginTop: 12 },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: '#0f172a',
    backgroundColor: '#f8fafc',
  },
  textArea: { minHeight: 100, textAlignVertical: 'top' },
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
