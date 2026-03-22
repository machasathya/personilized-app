import { useQueryClient } from '@tanstack/react-query';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback } from 'react';

import { queryKeys } from '@/lib/queryClient';
import { rescheduleAllAlarms } from '@/services/alarmScheduler';
import { syncHealthConnectDay } from '@/services/healthConnect';
import { useForegroundSync } from '@/hooks/useForegroundSync';
import * as repos from '@/db/repositories';
import { localDateString } from '@/utils/date';

export function ForegroundResync() {
  const qc = useQueryClient();
  const db = useSQLiteContext();
  const refresh = useCallback(async () => {
    const today = localDateString();
    await repos.syncTemplatesToDate(db, today);
    await rescheduleAllAlarms(db);
    await syncHealthConnectDay(db, today);
    await qc.invalidateQueries();
  }, [db, qc]);

  useForegroundSync(refresh, []);

  return null;
}
