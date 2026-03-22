import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSQLiteContext } from 'expo-sqlite';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import {
  Button,
  Dialog,
  List,
  Portal,
  Text,
  TextInput,
  FAB,
  Menu,
} from 'react-native-paper';
import { FlashList } from '@shopify/flash-list';

import * as repos from '@/db/repositories';
import { queryKeys } from '@/lib/queryClient';
import { useDateStore } from '@/stores/dateStore';
import type { FoodReference } from '@/types';

export default function NutritionScreen() {
  const db = useSQLiteContext();
  const qc = useQueryClient();
  const localDate = useDateStore((s) => s.selectedLocalDate);

  const refQuery = useQuery({
    queryKey: queryKeys.foodRef(),
    queryFn: () => repos.getFoodReference(db),
  });

  const logsQuery = useQuery({
    queryKey: queryKeys.foodLogs(localDate),
    queryFn: () => repos.getFoodLogsForDate(db, localDate),
  });

  const totalsQuery = useQuery({
    queryKey: queryKeys.nutritionTotals(localDate),
    queryFn: () => repos.getNutritionTotalsForDate(db, localDate),
  });

  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [grams, setGrams] = useState('100');
  const [selected, setSelected] = useState<FoodReference | null>(null);

  const macros = totalsQuery.data;

  const logFood = useMutation({
    mutationFn: async () => {
      if (!selected) return;
      const g = Math.max(0, parseFloat(grams) || 0);
      const ratio = g / 100;
      await repos.addFoodLog(db, {
        localDate,
        foodReferenceId: selected.id,
        foodName: selected.name,
        grams: g,
        calories: selected.caloriesPer100g * ratio,
        proteinG: selected.proteinGPer100g * ratio,
        carbsG: selected.carbsGPer100g * ratio,
        fatG: selected.fatGPer100g * ratio,
      });
    },
    onSuccess: async () => {
      setOpen(false);
      setGrams('100');
      setSelected(null);
      await qc.invalidateQueries({ queryKey: queryKeys.foodLogs(localDate) });
      await qc.invalidateQueries({ queryKey: queryKeys.nutritionTotals(localDate) });
      await qc.invalidateQueries({ queryKey: queryKeys.dashboard(localDate) });
    },
  });

  const summary = useMemo(() => {
    if (!macros) return '';
    return `kcal ${Math.round(macros.calories)} · P ${Math.round(macros.proteinG)}g · C ${Math.round(macros.carbsG)}g · F ${Math.round(macros.fatG)}g`;
  }, [macros]);

  return (
    <View className="flex-1 bg-gray-50 dark:bg-neutral-950">
      <View className="px-4 pt-4">
        <Text variant="headlineSmall">Nutrition</Text>
        <Text variant="bodyMedium" style={{ opacity: 0.7 }}>
          {localDate}
        </Text>
        <Text variant="titleMedium" className="mt-2">
          {summary || 'No meals logged'}
        </Text>
      </View>

      <View className="flex-1 min-h-[120px] mt-2">
        <FlashList
          data={logsQuery.data ?? []}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={
            <Text className="px-4 py-4 text-center" style={{ opacity: 0.6 }}>
              Log food from the reference list (per 100g values).
            </Text>
          }
          renderItem={({ item }) => (
            <List.Item
              title={item.foodName}
              description={`${item.grams}g · ${Math.round(item.calories)} kcal`}
            />
          )}
        />
      </View>

      <FAB icon="plus" style={{ position: 'absolute', right: 24, bottom: 24 }} onPress={() => setOpen(true)} />

      <Portal>
        <Dialog visible={open} onDismiss={() => setOpen(false)}>
          <Dialog.Title>Log food</Dialog.Title>
          <Dialog.Content>
            <Menu
              visible={menuOpen}
              onDismiss={() => setMenuOpen(false)}
              anchor={
                <Button mode="outlined" onPress={() => setMenuOpen(true)}>
                  {selected ? selected.name : 'Choose food'}
                </Button>
              }>
              {(refQuery.data ?? []).map((f) => (
                <Menu.Item
                  key={f.id}
                  onPress={() => {
                    setSelected(f);
                    setMenuOpen(false);
                  }}
                  title={f.name}
                />
              ))}
            </Menu>
            <TextInput
              label="Grams"
              keyboardType="decimal-pad"
              value={grams}
              onChangeText={setGrams}
              mode="outlined"
              className="mt-3"
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setOpen(false)}>Cancel</Button>
            <Button
              disabled={!selected}
              loading={logFood.isPending}
              onPress={() => logFood.mutate()}>
              Add
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}
