import 'react-native-get-random-values';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import {
  decryptSessionValue,
  encryptSessionValue,
  generateSessionKey,
} from '@/lib/session-crypto';

const SECURE_STORE_KEY = 'sinexcusas.session.encryption-key';
const STORAGE_PREFIX = 'sinexcusas.auth.';

let keyPromise: Promise<string> | null = null;

function getOrCreateKey(): Promise<string> {
  if (!keyPromise) {
    keyPromise = (async () => {
      const existing = await SecureStore.getItemAsync(SECURE_STORE_KEY);
      if (existing) {
        return existing;
      }
      const newKey = generateSessionKey();
      await SecureStore.setItemAsync(SECURE_STORE_KEY, newKey);
      return newKey;
    })().catch((error: unknown) => {
      keyPromise = null;
      throw error;
    });
  }
  return keyPromise;
}

function storageKey(key: string): string {
  return `${STORAGE_PREFIX}${key}`;
}

export const secureSessionStorage = {
  async getItem(key: string): Promise<string | null> {
    const stored = await AsyncStorage.getItem(storageKey(key));
    if (!stored) {
      return null;
    }

    try {
      const encryptionKey = await getOrCreateKey();
      return decryptSessionValue(stored, encryptionKey);
    } catch {
      await AsyncStorage.removeItem(storageKey(key));
      return null;
    }
  },

  async setItem(key: string, value: string): Promise<void> {
    const encryptionKey = await getOrCreateKey();
    const encrypted = encryptSessionValue(value, encryptionKey);
    await AsyncStorage.setItem(storageKey(key), encrypted);
  },

  async removeItem(key: string): Promise<void> {
    await AsyncStorage.removeItem(storageKey(key));
  },
};
