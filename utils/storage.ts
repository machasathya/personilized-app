import AsyncStorage from '@react-native-async-storage/async-storage';

import type { MMKV } from 'react-native-mmkv';

let mmkv: MMKV | null = null;

try {
  const { createMMKV } = require('react-native-mmkv') as typeof import('react-native-mmkv');
  mmkv = createMMKV({ id: 'my-day-planner' });
} catch {
  mmkv = null;
}

const PREFIX = 'mdp:';

export const storage = {
  getString(key: string): string | undefined {
    if (mmkv) return mmkv.getString(key);
    return undefined;
  },
  set(key: string, value: string): void {
    if (mmkv) {
      mmkv.set(key, value);
      return;
    }
    void AsyncStorage.setItem(PREFIX + key, value);
  },
  getStringAsync: async (key: string): Promise<string | null> => {
    if (mmkv) return mmkv.getString(key) ?? null;
    return AsyncStorage.getItem(PREFIX + key);
  },
  setAsync: async (key: string, value: string): Promise<void> => {
    if (mmkv) {
      mmkv.set(key, value);
      return;
    }
    await AsyncStorage.setItem(PREFIX + key, value);
  },
  delete(key: string): void {
    if (mmkv) {
      mmkv.remove(key);
      return;
    }
    void AsyncStorage.removeItem(PREFIX + key);
  },
};

export const STORAGE_KEYS = {
  lastActiveLocalDate: 'lastActiveLocalDate',
} as const;
