import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { useEffect, useCallback } from 'react';
import { subscribeAppForeground } from '@/services/dayBoundary';

export function useForegroundSync(
  refresh: (db: SQLiteDatabase) => Promise<void>,
  deps: unknown[] = []
): void {
  const db = useSQLiteContext();
  const run = useCallback(async () => {
    await refresh(db);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, ...deps]);

  useEffect(() => {
    return subscribeAppForeground(() => {
      void run();
    });
  }, [run]);
}
