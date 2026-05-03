import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Use local IP for testing on physical devices (e.g., http://192.168.1.100:5000/api/v1)
// Replace with your actual local IP
export const api = axios.create({ baseURL: 'http://192.168.1.100:5000/api/v1' });

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
