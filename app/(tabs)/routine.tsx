import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { View } from 'react-native';
import { Checkbox, FAB, List, Portal, Text, TextInput, Button, Dialog, SegmentedButtons } from 'react-native-paper';
import { FlashList } from '@shopify/flash-list';

import * as repos from '@/db/repositories';
import { queryKeys } from '@/lib/queryClient';
import { useDateStore } from '@/stores/dateStore';
import type { TaskPeriod } from '@/types';

const PERIODS: TaskPeriod[] = ['morning', 'afternoon', 'evening', 'anytime'];

export default function RoutineScreen() {
  const db = useSQLiteContext();
  const qc = useQueryClient();
  const localDate = useDateStore((s) => s.selectedLocalDate);

  const tasksQuery = useQuery({
    queryKey: queryKeys.tasks(localDate),
    queryFn: async () => {
      await repos.syncTemplatesToDate(db, localDate);
      return repos.getTasksForDate(db, localDate);
    },
  });

  const templatesQuery = useQuery({
    queryKey: queryKeys.templates(),
    queryFn: () => repos.getTemplates(db),
  });

  const [addOpen, setAddOpen] = useState(false);
  const [tplOpen, setTplOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('');
  const [period, setPeriod] = useState<TaskPeriod>('anytime');
  const [tplTitle, setTplTitle] = useState('');
  const [tplTime, setTplTime] = useState('');
  const [tplPeriod, setTplPeriod] = useState<TaskPeriod>('morning');

  const addTask = useMutation({
    mutationFn: async () => {
      await repos.addAdHocTask(db, {
        title: title.trim() || 'Task',
        scheduledTime: time.trim() || null,
        period,
        localDate,
      });
    },
    onSuccess: async () => {
      setAddOpen(false);
      setTitle('');
      setTime('');
      await qc.invalidateQueries({ queryKey: queryKeys.tasks(localDate) });
      await qc.invalidateQueries({ queryKey: queryKeys.dashboard(localDate) });
    },
  });

  const addTpl = useMutation({
    mutationFn: async () => {
      await repos.addTemplate(db, {
        title: tplTitle.trim() || 'Habit',
        scheduledTime: tplTime.trim() || null,
        period: tplPeriod,
      });
    },
    onSuccess: async () => {
      setTplOpen(false);
      setTplTitle('');
      setTplTime('');
      await qc.invalidateQueries({ queryKey: queryKeys.templates() });
    },
  });

  const toggleDone = useMutation({
    mutationFn: async (p: { id: string; completed: boolean }) => {
      await repos.setTaskCompleted(db, p.id, p.completed);
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: queryKeys.tasks(localDate) });
      await qc.invalidateQueries({ queryKey: queryKeys.dashboard(localDate) });
    },
  });

  const removeTask = useMutation({
    mutationFn: (id: string) => repos.deleteTask(db, id),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: queryKeys.tasks(localDate) });
      await qc.invalidateQueries({ queryKey: queryKeys.dashboard(localDate) });
    },
  });

  const removeTpl = useMutation({
    mutationFn: (id: string) => repos.deleteTemplate(db, id),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: queryKeys.templates() });
    },
  });

  const total = tasksQuery.data?.length ?? 0;
  const done = tasksQuery.data?.filter((t) => t.completedAt).length ?? 0;

  return (
    <View className="flex-1 bg-gray-50 dark:bg-neutral-950">
      <View className="px-4 pt-3 pb-2">
        <Text variant="titleLarge">Today&apos;s routine</Text>
        <Text variant="bodyMedium" style={{ opacity: 0.7 }}>
          {done} of {total} complete · {localDate}
        </Text>
      </View>

      <View className="flex-1 min-h-[200px] px-2">
        <FlashList
          data={tasksQuery.data ?? []}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={
            <Text className="px-4 py-6 text-center" style={{ opacity: 0.6 }}>
              No tasks yet. Add a one-off task or create a repeating template.
            </Text>
          }
          renderItem={({ item }) => (
            <List.Item
              title={item.title}
              description={`${item.period}${item.scheduledTime ? ` · ${item.scheduledTime}` : ''}`}
              left={() => (
                <Checkbox
                  status={item.completedAt ? 'checked' : 'unchecked'}
                  onPress={() =>
                    toggleDone.mutate({ id: item.id, completed: !item.completedAt })
                  }
                />
              )}
              right={() => (
                <Button onPress={() => removeTask.mutate(item.id)} textColor="#b3261e">
                  Delete
                </Button>
              )}
            />
          )}
        />
      </View>

      <View className="px-4 pb-2">
        <Text variant="titleSmall" style={{ marginBottom: 8 }}>
          Templates (repeat daily)
        </Text>
        {(templatesQuery.data ?? []).map((t) => (
          <List.Item
            key={t.id}
            title={t.title}
            description={t.period}
            right={() => (
              <Button onPress={() => removeTpl.mutate(t.id)} textColor="#b3261e">
                Remove
              </Button>
            )}
          />
        ))}
      </View>

      <FAB icon="plus" style={{ position: 'absolute', right: 24, bottom: 24 }} onPress={() => setAddOpen(true)} />
      <FAB
        icon="repeat"
        size="small"
        style={{ position: 'absolute', right: 24, bottom: 96 }}
        onPress={() => setTplOpen(true)}
      />

      <Portal>
        <Dialog visible={addOpen} onDismiss={() => setAddOpen(false)}>
          <Dialog.Title>Add task for today</Dialog.Title>
          <Dialog.Content>
            <TextInput label="Title" value={title} onChangeText={setTitle} mode="outlined" className="mb-2" />
            <TextInput
              label="Time (optional)"
              placeholder="08:30"
              value={time}
              onChangeText={setTime}
              mode="outlined"
              className="mb-2"
            />
            <Text variant="labelLarge" className="mb-1">
              Period
            </Text>
            <SegmentedButtons
              value={period}
              onValueChange={(v) => setPeriod(v as TaskPeriod)}
              buttons={PERIODS.map((p) => ({ value: p, label: p }))}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setAddOpen(false)}>Cancel</Button>
            <Button loading={addTask.isPending} onPress={() => addTask.mutate()}>
              Save
            </Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog visible={tplOpen} onDismiss={() => setTplOpen(false)}>
          <Dialog.Title>New daily template</Dialog.Title>
          <Dialog.Content>
            <TextInput label="Title" value={tplTitle} onChangeText={setTplTitle} mode="outlined" className="mb-2" />
            <TextInput
              label="Time (optional)"
              value={tplTime}
              onChangeText={setTplTime}
              mode="outlined"
              className="mb-2"
            />
            <SegmentedButtons
              value={tplPeriod}
              onValueChange={(v) => setTplPeriod(v as TaskPeriod)}
              buttons={PERIODS.map((p) => ({ value: p, label: p }))}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setTplOpen(false)}>Cancel</Button>
            <Button loading={addTpl.isPending} onPress={() => addTpl.mutate()}>
              Save
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}
