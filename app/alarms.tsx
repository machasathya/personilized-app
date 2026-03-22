import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import {
  Button,
  Dialog,
  FAB,
  List,
  Portal,
  Switch,
  Text,
  TextInput,
} from 'react-native-paper';

import * as repos from '@/db/repositories';
import { queryKeys } from '@/lib/queryClient';
import { scheduleAlarmNotification } from '@/services/alarmScheduler';
import { cancelScheduledNotification } from '@/services/notifications';
import type { Alarm } from '@/types';
import { createId } from '@/utils/id';

export default function AlarmsScreen() {
  const db = useSQLiteContext();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState('Reminder');
  const [pickerDate, setPickerDate] = useState(new Date());
  const [showPicker, setShowPicker] = useState(false);

  const alarmsQuery = useQuery({
    queryKey: queryKeys.alarms(),
    queryFn: () => repos.getAlarms(db),
  });

  const saveAlarm = useMutation({
    mutationFn: async () => {
      const hour = pickerDate.getHours();
      const minute = pickerDate.getMinutes();
      const draft: Omit<Alarm, 'createdAt'> = {
        id: createId(),
        label: label.trim() || 'Alarm',
        hour,
        minute,
        repeatRule: { weekdays: [] },
        enabled: true,
        notificationId: null,
        nextFireAt: null,
      };
      const saved = await repos.upsertAlarm(db, draft);
      await scheduleAlarmNotification(db, saved);
    },
    onSuccess: async () => {
      setOpen(false);
      setLabel('Reminder');
      await qc.invalidateQueries({ queryKey: queryKeys.alarms() });
    },
  });

  const toggle = useMutation({
    mutationFn: async (a: Alarm) => {
      const next = { ...a, enabled: !a.enabled };
      const saved = await repos.upsertAlarm(db, next);
      await scheduleAlarmNotification(db, saved);
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: queryKeys.alarms() });
    },
  });

  const remove = useMutation({
    mutationFn: async (a: Alarm) => {
      await cancelScheduledNotification(a.notificationId ?? undefined);
      await repos.deleteAlarm(db, a.id);
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: queryKeys.alarms() });
    },
  });

  return (
    <View className="flex-1 bg-gray-50 dark:bg-neutral-950">
      <Stack.Screen options={{ title: 'Alarms' }} />
      <ScrollView className="flex-1 px-2">
        {(alarmsQuery.data ?? []).map((a) => (
          <List.Item
            key={a.id}
            title={a.label}
            description={`${String(a.hour).padStart(2, '0')}:${String(a.minute).padStart(2, '0')}`}
            right={() => (
              <View className="flex-row items-center">
                <Switch value={a.enabled} onValueChange={() => toggle.mutate(a)} />
                <Button textColor="#b3261e" onPress={() => remove.mutate(a)}>
                  Delete
                </Button>
              </View>
            )}
          />
        ))}
      </ScrollView>

      <FAB icon="plus" style={{ position: 'absolute', right: 24, bottom: 24 }} onPress={() => setOpen(true)} />

      <Portal>
        <Dialog visible={open} onDismiss={() => setOpen(false)}>
          <Dialog.Title>New alarm</Dialog.Title>
          <Dialog.Content>
            <TextInput label="Label" value={label} onChangeText={setLabel} mode="outlined" />
            <Button className="mt-3" mode="outlined" onPress={() => setShowPicker(true)}>
              Time: {pickerDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Button>
            {showPicker ? (
              <DateTimePicker
                value={pickerDate}
                mode="time"
                display="default"
                onChange={(_, d) => {
                  setShowPicker(false);
                  if (d) setPickerDate(d);
                }}
              />
            ) : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setOpen(false)}>Cancel</Button>
            <Button loading={saveAlarm.isPending} onPress={() => saveAlarm.mutate()}>
              Save
          </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}
