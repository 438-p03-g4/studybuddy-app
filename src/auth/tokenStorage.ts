import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const STORAGE_KEY = 'studybuddy.access-token';

type StoredToken = {
  accessToken: string;
  expiresAt: number;
};

export async function saveAccessToken(
  accessToken: string,
  expiresIn: number
): Promise<void> {
  if (
    !accessToken.trim() ||
    !Number.isFinite(expiresIn) ||
    expiresIn <= 0 ||
    expiresIn > 3600
  ) {
    throw new Error('The backend returned an invalid token response.');
  }

  const storedToken: StoredToken = {
    accessToken,
    expiresAt: Date.now() + expiresIn * 1000,
  };

  const value = JSON.stringify(storedToken);

  if (Platform.OS === 'web') {
    if (typeof window === 'undefined') {
      throw new Error('Token storage requires a browser.');
    }

    window.sessionStorage.setItem(STORAGE_KEY, value);
    return;
  }

  await SecureStore.setItemAsync(STORAGE_KEY, value);
}

export async function getAccessToken(): Promise<string | null> {
  let value: string | null;

  if (Platform.OS === 'web') {
    if (typeof window === 'undefined') return null;

    value = window.sessionStorage.getItem(STORAGE_KEY);
  } else {
    value = await SecureStore.getItemAsync(STORAGE_KEY);
  }

  if (!value) return null;

  let stored: unknown;

  try {
    stored = JSON.parse(value);
  } catch {
    await clearAccessToken();
    return null;
  }

  if (
    typeof stored !== 'object' ||
    stored === null ||
    !('accessToken' in stored) ||
    typeof stored.accessToken !== 'string' ||
    !stored.accessToken.trim() ||
    !('expiresAt' in stored) ||
    typeof stored.expiresAt !== 'number' ||
    !Number.isFinite(stored.expiresAt) ||
    stored.expiresAt <= Date.now()
  ) {
    await clearAccessToken();
    return null;
  }

  return stored.accessToken;
}

export async function clearAccessToken(): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(STORAGE_KEY);
    }
    return;
  }

  await SecureStore.deleteItemAsync(STORAGE_KEY);
}