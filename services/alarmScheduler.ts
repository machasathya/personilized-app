import * as Notifications from 'expo-notifications';
import type { SQLiteDatabase } from 'expo-sqlite';
import type { Alarm } from '@/types';
import * as repos from '@/db/repositories';
import {
  alarmChannelId,
  cancelScheduledNotification,
  computeNextFireUtc,
  ensureNotificationChannels,
  requestNotificationPermissions,
} from '@/services/notifications';

export async function scheduleAlarmNotification(
  db: SQLiteDatabase,
  alarm: Alarm
): Promise<void> {
  await ensureNotificationChannels();
  await cancelScheduledNotification(alarm.notificationId ?? undefined);
  if (!alarm.enabled) {
    await repos.updateAlarmMeta(db, alarm.id, { notificationId: null, nextFireAt: null });
    return;
  }
  const ok = await requestNotificationPermissions();
  if (!ok) {
    await repos.updateAlarmMeta(db, alarm.id, { notificationId: null, nextFireAt: null });
    return;
  }
  const when = computeNextFireUtc(
    alarm.hour,
    alarm.minute,
    alarm.repeatRule.weekdays?.length ? alarm.repeatRule.weekdays : null
  );
  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: alarm.label,
      body: 'Reminder from My Day Planner',
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: when,
      channelId: alarmChannelId(),
    },
  });
  await repos.updateAlarmMeta(db, alarm.id, {
    notificationId: id,
    nextFireAt: when.toISOString(),
  });
}

export async function rescheduleAllAlarms(db: SQLiteDatabase): Promise<void> {
  const alarms = await repos.getAlarms(db);
  for (const a of alarms) {
    await scheduleAlarmNotification(db, a);
  }
}
