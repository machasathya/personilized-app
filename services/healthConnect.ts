import { Platform } from 'react-native';
import dayjs from 'dayjs';
import type { SQLiteDatabase } from 'expo-sqlite';
import * as repos from '@/db/repositories';

type HC = typeof import('react-native-health-connect');

function loadHc(): HC | null {
  if (Platform.OS !== 'android') return null;
  try {
    return require('react-native-health-connect') as HC;
  } catch {
    return null;
  }
}

export function isHealthConnectModuleLoaded(): boolean {
  return loadHc() != null;
}

export async function requestHealthConnectPermissions(): Promise<boolean> {
  const hc = loadHc();
  if (!hc) return false;
  const status = await hc.getSdkStatus();
  if (status !== hc.SdkAvailabilityStatus.SDK_AVAILABLE) return false;
  const ok = await hc.initialize();
  if (!ok) return false;
  await hc.requestPermission([
    { accessType: 'read', recordType: 'Steps' },
    { accessType: 'read', recordType: 'SleepSession' },
  ]);
  return true;
}

/** Pull steps + sleep for local calendar date into SQLite. No-op if HC unavailable. */
export async function syncHealthConnectDay(
  db: SQLiteDatabase,
  localDate: string
): Promise<void> {
  const hc = loadHc();
  if (!hc) return;
  try {
    const status = await hc.getSdkStatus();
    if (status !== hc.SdkAvailabilityStatus.SDK_AVAILABLE) return;
    const init = await hc.initialize();
    if (!init) return;
    const startTime = dayjs(localDate).startOf('day').toISOString();
    const endTime = dayjs(localDate).endOf('day').toISOString();
    const range = { operator: 'between' as const, startTime, endTime };

    const stepsAgg = await hc.aggregateRecord({
      recordType: 'Steps',
      timeRangeFilter: range,
    });
    if (typeof (stepsAgg as { COUNT_TOTAL?: number }).COUNT_TOTAL === 'number') {
      await repos.setStepSnapshot(
        db,
        localDate,
        Math.round((stepsAgg as { COUNT_TOTAL: number }).COUNT_TOTAL)
      );
    }

    const sleepAgg = await hc.aggregateRecord({
      recordType: 'SleepSession',
      timeRangeFilter: range,
    });
    const sleepTotal = (sleepAgg as { SLEEP_DURATION_TOTAL?: number }).SLEEP_DURATION_TOTAL;
    if (typeof sleepTotal === 'number' && sleepTotal > 0) {
      const minutes = Math.round(sleepTotal / 60_000);
      await repos.upsertSleepLog(db, {
        localDate,
        minutes,
        source: 'health_connect',
      });
    }
  } catch {
    /* HC not installed, denied, or device unsupported */
  }
}
