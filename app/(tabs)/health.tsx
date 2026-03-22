import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Button, Text, TextInput, Card } from 'react-native-paper';

import * as repos from '@/db/repositories';
import { queryKeys } from '@/lib/queryClient';
import { requestHealthConnectPermissions, syncHealthConnectDay } from '@/services/healthConnect';
import { useDateStore } from '@/stores/dateStore';
import { useHealthUiStore } from '@/stores/healthUiStore';
import { minutesToHm } from '@/utils/date';

export default function HealthScreen() {
  const db = useSQLiteContext();
  const qc = useQueryClient();
  const localDate = useDateStore((s) => s.selectedLocalDate);
  const setHealthMsg = useHealthUiStore((s) => s.setLastHealthMessage);
  const [sleepMin, setSleepMin] = useState('480');

  const healthQuery = useQuery({
    queryKey: ['health', localDate] as const,
    queryFn: async () => {
      const [water, steps, sleep] = await Promise.all([
        repos.getWaterTotalForDate(db, localDate),
        repos.getStepSnapshot(db, localDate),
        repos.getSleepForDate(db, localDate),
      ]);
      return { water, steps, sleep };
    },
  });

  const profileQuery = useQuery({
    queryKey: queryKeys.profile(),
    queryFn: () => repos.getProfile(db),
  });

  const addWater = useMutation({
    mutationFn: (ml: number) => repos.addWaterLog(db, localDate, ml),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['health', localDate] });
      await qc.invalidateQueries({ queryKey: queryKeys.dashboard(localDate) });
    },
  });

  const saveSleep = useMutation({
    mutationFn: async () => {
      const m = Math.max(0, parseInt(sleepMin, 10) || 0);
      await repos.upsertSleepLog(db, { localDate, minutes: m, source: 'manual' });
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['health', localDate] });
      await qc.invalidateQueries({ queryKey: queryKeys.dashboard(localDate) });
    },
  });

  const pullHc = useMutation({
    mutationFn: async () => {
      await requestHealthConnectPermissions();
      await syncHealthConnectDay(db, localDate);
    },
    onSuccess: async () => {
      setHealthMsg(null);
      await qc.invalidateQueries({ queryKey: ['health', localDate] });
      await qc.invalidateQueries({ queryKey: queryKeys.dashboard(localDate) });
    },
    onError: (e) => {
      setHealthMsg(e instanceof Error ? e.message : 'Health Connect sync failed');
    },
  });

  const waterGoal = profileQuery.data?.waterGoalMl ?? 2000;
  const stepGoal = profileQuery.data?.stepGoal ?? 8000;
  const h = healthQuery.data;
  const hcMsg = useHealthUiStore((s) => s.lastHealthMessage);

  return (
    <ScrollView className="flex-1 bg-gray-50 dark:bg-neutral-950 px-4 pt-4 pb-24">
      <Text variant="headlineSmall" className="mb-2">
        Health · {localDate}
      </Text>

      <Card mode="outlined" className="mb-3">
        <Card.Content>
          <Text variant="titleMedium">Steps</Text>
          <Text variant="displaySmall">
            {h?.steps ?? 0} / {stepGoal}
          </Text>
          <Button mode="contained-tonal" className="mt-2" onPress={() => pullHc.mutate()} loading={pullHc.isPending}>
            Sync Health Connect
          </Button>
          <Text variant="bodySmall" style={{ marginTop: 8, opacity: 0.7 }}>
            Requires a dev build with Health Connect on device. Falls back to manual goals only in Expo Go.
          </Text>
          {hcMsg ? (
            <Text variant="labelSmall" style={{ marginTop: 8, color: '#b3261e' }}>
              {hcMsg}
            </Text>
          ) : null}
        </Card.Content>
      </Card>

      <Card mode="outlined" className="mb-3">
        <Card.Content>
          <Text variant="titleMedium">Water</Text>
          <Text variant="headlineMedium">
            {h?.water ?? 0} / {waterGoal} ml
          </Text>
          <View className="flex-row flex-wrap gap-2 mt-3">
            {[200, 250, 500].map((ml) => (
              <Button key={ml} mode="outlined" onPress={() => addWater.mutate(ml)}>
                +{ml} ml
              </Button>
            ))}
          </View>
        </Card.Content>
      </Card>

      <Card mode="outlined" className="mb-3">
        <Card.Content>
          <Text variant="titleMedium">Sleep</Text>
          <Text variant="bodyLarge" className="mb-2">
            Logged: {h?.sleep ? minutesToHm(h.sleep.minutes) : '—'}
          </Text>
          <TextInput
            label="Minutes asleep (manual)"
            keyboardType="number-pad"
            value={sleepMin}
            onChangeText={setSleepMin}
            mode="outlined"
          />
          <Button className="mt-2" mode="contained" onPress={() => saveSleep.mutate()} loading={saveSleep.isPending}>
            Save sleep
          </Button>
        </Card.Content>
      </Card>
    </ScrollView>
  );
}
