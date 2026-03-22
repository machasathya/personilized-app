import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Platform, ScrollView } from 'react-native';
import { Button, Text, TextInput } from 'react-native-paper';

import * as repos from '@/db/repositories';
import { queryKeys } from '@/lib/queryClient';

export default function ProfileModal() {
  const db = useSQLiteContext();
  const qc = useQueryClient();
  const profileQuery = useQuery({
    queryKey: queryKeys.profile(),
    queryFn: () => repos.getProfile(db),
  });

  const [height, setHeight] = useState('');
  const [water, setWater] = useState('');
  const [steps, setSteps] = useState('');
  const [cal, setCal] = useState('');

  useEffect(() => {
    const p = profileQuery.data;
    if (!p) return;
    setHeight(p.heightCm != null ? String(p.heightCm) : '');
    setWater(String(p.waterGoalMl));
    setSteps(String(p.stepGoal));
    setCal(p.dailyCalorieGoal != null ? String(p.dailyCalorieGoal) : '');
  }, [profileQuery.data]);

  const save = useMutation({
    mutationFn: async () => {
      await repos.saveProfile(db, {
        heightCm: height.trim() === '' ? null : parseFloat(height),
        waterGoalMl: water.trim() === '' ? undefined : parseInt(water, 10),
        stepGoal: steps.trim() === '' ? undefined : parseInt(steps, 10),
        dailyCalorieGoal: cal.trim() === '' ? null : parseInt(cal, 10),
      });
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: queryKeys.profile() });
      await qc.invalidateQueries();
    },
  });

  return (
    <ScrollView className="flex-1 bg-white dark:bg-neutral-950 px-4 pt-4">
      <Stack.Screen options={{ title: 'Profile & goals' }} />
      <Text variant="headlineSmall" className="mb-2">
        Stored only on this device
      </Text>
      <TextInput
        label="Height (cm) — for BMI"
        keyboardType="decimal-pad"
        value={height}
        onChangeText={setHeight}
        mode="outlined"
      />
      <TextInput
        label="Daily water goal (ml)"
        keyboardType="number-pad"
        value={water}
        onChangeText={setWater}
        mode="outlined"
        className="mt-2"
      />
      <TextInput
        label="Daily step goal"
        keyboardType="number-pad"
        value={steps}
        onChangeText={setSteps}
        mode="outlined"
        className="mt-2"
      />
      <TextInput
        label="Daily calorie goal (kcal)"
        keyboardType="number-pad"
        value={cal}
        onChangeText={setCal}
        mode="outlined"
        className="mt-2"
      />
      <Button mode="contained" className="mt-4 mb-8" onPress={() => save.mutate()} loading={save.isPending}>
        Save
      </Button>
      <StatusBar style={Platform.OS === 'ios' ? 'light' : 'auto'} />
    </ScrollView>
  );
}
