import { QueryClientProvider } from '@tanstack/react-query';
import { SQLiteProvider, type SQLiteDatabase } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { runMigrations } from '@/db/migrate';
import { seedFoodReferenceIfEmpty } from '@/db/seedFood';
import { queryClient } from '@/lib/queryClient';
import { registerBackgroundRescheduleTask } from '@/services/backgroundSync';
import { initLastActiveDate, subscribeAppForeground } from '@/services/dayBoundary';
import { ensureNotificationChannels } from '@/services/notifications';
import { rescheduleAllAlarms } from '@/services/alarmScheduler';
import { syncHealthConnectDay } from '@/services/healthConnect';
import { paperDarkTheme, paperLightTheme } from '@/theme/paperTheme';
import { useDateStore } from '@/stores/dateStore';
import { localDateString } from '@/utils/date';
import * as Notifications from 'expo-notifications';

async function initDatabase(db: SQLiteDatabase): Promise<void> {
  await runMigrations(db);
  await seedFoodReferenceIfEmpty(db);
}

type Props = { children: React.ReactNode };

export function AppProviders({ children }: Props) {
  const scheme = useColorScheme();
  const theme = scheme === 'dark' ? paperDarkTheme() : paperLightTheme();
  const resetToToday = useDateStore((s) => s.resetToToday);

  const onDbInit = useCallback(async (db: SQLiteDatabase) => {
    await initDatabase(db);
    await ensureNotificationChannels();
    initLastActiveDate();
    await rescheduleAllAlarms(db);
    void registerBackgroundRescheduleTask();
    const today = localDateString();
    await syncHealthConnectDay(db, today);
  }, []);

  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener(() => {
      resetToToday();
    });
    return () => sub.remove();
  }, [resetToToday]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <SQLiteProvider databaseName="my-day-planner.db" onInit={onDbInit}>
          <QueryClientProvider client={queryClient}>
            <PaperProvider theme={theme}>
              <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
              {children}
            </PaperProvider>
          </QueryClientProvider>
        </SQLiteProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
