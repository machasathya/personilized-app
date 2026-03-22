import { AppState, type AppStateStatus } from 'react-native';
import { STORAGE_KEYS, storage } from '@/utils/storage';
import { localDateString } from '@/utils/date';

export function initLastActiveDate(): void {
  const today = localDateString();
  if (!storage.getString(STORAGE_KEYS.lastActiveLocalDate)) {
    storage.set(STORAGE_KEYS.lastActiveLocalDate, today);
  }
}

export function subscribeAppForeground(onActive: () => void): () => void {
  let last: AppStateStatus = AppState.currentState;
  const sub = AppState.addEventListener('change', (next) => {
    const wasBg = last !== 'active';
    last = next;
    if (wasBg && next === 'active') {
      const today = localDateString();
      storage.set(STORAGE_KEYS.lastActiveLocalDate, today);
      onActive();
    }
  });
  return () => sub.remove();
}
