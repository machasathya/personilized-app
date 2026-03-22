import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Button, Text, TextInput, Card } from 'react-native-paper';

import { WeightVictoryChart } from '@/components/WeightVictoryChart';
import * as repos from '@/db/repositories';
import { queryKeys } from '@/lib/queryClient';
import { useDateStore } from '@/stores/dateStore';
import { computeBmiKgM2, bmiCategory } from '@/utils/bmi';
import { localDateString } from '@/utils/date';

export default function WeightScreen() {
  const db = useSQLiteContext();
  const qc = useQueryClient();
  const [kg, setKg] = useState('70');
  const [note, setNote] = useState('');

  const logsQuery = useQuery({
    queryKey: queryKeys.weightLogs(),
    queryFn: () => repos.getWeightLogs(db, 120),
  });

  const profileQuery = useQuery({
    queryKey: queryKeys.profile(),
    queryFn: () => repos.getProfile(db),
  });

  const addWeight = useMutation({
    mutationFn: async () => {
      const v = parseFloat(kg);
      if (Number.isNaN(v) || v <= 0) return;
      await repos.addWeightLog(db, {
        localDate: localDateString(),
        kg: v,
        note: note.trim() || null,
      });
    },
    onSuccess: async () => {
      setNote('');
      await qc.invalidateQueries({ queryKey: queryKeys.weightLogs() });
      await qc.invalidateQueries({ queryKey: queryKeys.dashboard(localDateString()) });
    },
  });

  const latest = logsQuery.data?.[0];
  const height = profileQuery.data?.heightCm ?? null;
  const bmi = latest && height ? computeBmiKgM2(latest.kg, height) : null;

  return (
    <ScrollView className="flex-1 bg-gray-50 dark:bg-neutral-950 px-4 pt-4 pb-24">
      <Text variant="headlineSmall">Weight & BMI</Text>

      <Card mode="outlined" className="mt-3 mb-3">
        <Card.Content>
          <Text variant="titleMedium">Log weight (kg)</Text>
          <TextInput label="kg" keyboardType="decimal-pad" value={kg} onChangeText={setKg} mode="outlined" />
          <TextInput
            label="Note (optional)"
            value={note}
            onChangeText={setNote}
            mode="outlined"
            className="mt-2"
          />
          <Button className="mt-2" mode="contained" onPress={() => addWeight.mutate()} loading={addWeight.isPending}>
            Save
          </Button>
        </Card.Content>
      </Card>

      {latest ? (
        <Card mode="elevated" className="mb-3">
          <Card.Content>
            <Text variant="titleMedium">Latest</Text>
            <Text variant="displaySmall">{latest.kg} kg</Text>
            <Text variant="bodyMedium">{latest.localDate}</Text>
            {bmi != null ? (
              <Text variant="titleLarge" className="mt-2">
                BMI {bmi} ({bmiCategory(bmi)})
              </Text>
            ) : (
              <Text variant="bodySmall" style={{ marginTop: 8, opacity: 0.7 }}>
                Set height in Profile & goals to compute BMI.
              </Text>
            )}
          </Card.Content>
        </Card>
      ) : null}

      <Card mode="outlined" className="mb-3">
        <Card.Content>
          <Text variant="titleMedium" className="mb-2">
            Trend (Victory Native)
          </Text>
          <WeightVictoryChart logs={logsQuery.data ?? []} />
        </Card.Content>
      </Card>
    </ScrollView>
  );
}
