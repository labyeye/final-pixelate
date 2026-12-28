import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

// In development the dashboard runs on the same computer as Expo, so its address is
// already known. Set EXPO_PUBLIC_API_URL (for example in .env.local) to use another server.
const devHost = Constants.expoConfig?.hostUri?.split(':')[0] || 'localhost';

export const BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  (__DEV__ ? `http://${devHost}:9002/api` : 'https://backend.pixelatenest.com/api');

// AuthContext registers itself here so an ended session returns to the login screen.
let onSignedOut: () => void = () => {};
export const setSignedOutHandler = (fn: () => void) => {
  onSignedOut = fn;
};

const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use(async config => {
  const token = await AsyncStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  res => res,
  async error => {
    // Only an ended session answers "unauthorized"; a wrong password is also a 401.
    if (
      error.response?.status === 401 &&
      error.response.data?.error === 'unauthorized'
    ) {
      onSignedOut();
    }
    return Promise.reject(error);
  },
);

export default apiClient;
