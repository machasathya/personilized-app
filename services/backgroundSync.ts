import * as BackgroundFetch from 'expo-background-fetch';
import * as TaskManager from 'expo-task-manager';

const TASK = 'mydayplanner-background-resync';

TaskManager.defineTask(TASK, async () => {
  /** Full SQLite + alarm work runs on foreground via `ForegroundResync`. */
  return BackgroundFetch.BackgroundFetchResult.NoData;
});

/**
 * Registers a best-effort background fetch task so the OS may wake the app occasionally.
 * Alarm rescheduling still runs on every cold start and foreground in `ForegroundResync`.
 */
export async function registerBackgroundRescheduleTask(): Promise<void> {
  const status = await BackgroundFetch.getStatusAsync();
  if (status === BackgroundFetch.BackgroundFetchStatus.Restricted) return;
  const registered = await TaskManager.isTaskRegisteredAsync(TASK);
  if (!registered) {
    await BackgroundFetch.registerTaskAsync(TASK, {
      minimumInterval: 12 * 60,
      stopOnTerminate: false,
      startOnBoot: true,
    });
  }
}
