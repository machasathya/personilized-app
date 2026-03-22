import { useQuery } from '@tanstack/react-query';
import { useSQLiteContext } from 'expo-sqlite';

import * as repos from '@/db/repositories';
import { queryKeys } from '@/lib/queryClient';

export function useDashboard(localDate: string) {
  const db = useSQLiteContext();
  return useQuery({
    queryKey: queryKeys.dashboard(localDate),
    queryFn: async () => {
      const [tasks, nutrition, water, steps, sleep, profile] = await Promise.all([
        repos.getTaskProgressForDate(db, localDate),
        repos.getNutritionTotalsForDate(db, localDate),
        repos.getWaterTotalForDate(db, localDate),
        repos.getStepSnapshot(db, localDate),
        repos.getSleepForDate(db, localDate),
        repos.getProfile(db),
      ]);
      return { tasks, nutrition, water, steps, sleep, profile };
    },
  });
}
