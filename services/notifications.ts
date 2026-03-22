import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

const CHANNEL_ID = 'alarms';

export async function ensureNotificationChannels(): Promise<void> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Alarms & reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      sound: 'default',
    });
  }
}

export async function requestNotificationPermissions(): Promise<boolean> {
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

export function alarmChannelId(): string {
  return CHANNEL_ID;
}

export async function cancelScheduledNotification(identifier: string | null | undefined) {
  if (!identifier) return;
  await Notifications.cancelScheduledNotificationAsync(identifier);
}

/** Next fire: today at hour:minute if still in future, else tomorrow (or next matching weekday). */
export function computeNextFireUtc(
  hour: number,
  minute: number,
  weekdays: number[] | null
): Date {
  const now = new Date();
  const next = new Date(now);
  next.setSeconds(0, 0);
  next.setHours(hour, minute, 0, 0);
  const matchesDay = (d: Date) => {
    if (!weekdays || weekdays.length === 0) return true;
    return weekdays.includes(d.getDay());
  };
  let guard = 0;
  while (guard++ < 14) {
    if (next > now && matchesDay(next)) return next;
    next.setDate(next.getDate() + 1);
    next.setHours(hour, minute, 0, 0);
  }
  return new Date(now.getTime() + 60_000);
}
