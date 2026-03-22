import dayjs from 'dayjs';
import { Link } from 'expo-router';
import LottieView from 'lottie-react-native';
import { ScrollView, View } from 'react-native';
import { Button, Text } from 'react-native-paper';

import { SummaryCard } from '@/components/SummaryCard';
import { useDashboard } from '@/hooks/useDashboard';
import { useDateStore } from '@/stores/dateStore';
import { minutesToHm } from '@/utils/date';

const lottieSource = require('@/assets/lottie/pulse.json');

export default function DashboardScreen() {
  const date = useDateStore((s) => s.selectedLocalDate);
  const setDate = useDateStore((s) => s.setSelectedLocalDate);
  const resetToToday = useDateStore((s) => s.resetToToday);
  const { data, isPending, refetch } = useDashboard(date);

  const profile = data?.profile;
  const waterGoal = profile?.waterGoalMl ?? 2000;
  const stepGoal = profile?.stepGoal ?? 8000;
  const calGoal = profile?.dailyCalorieGoal ?? 2000;

  const taskLine = data
    ? `${data.tasks.done} / ${data.tasks.total} tasks`
    : '—';
  const waterLine = data ? `${data.water} / ${waterGoal} ml` : '—';
  const stepLine = data ? `${data.steps} / ${stepGoal} steps` : '—';
  const calLine = data
    ? `${Math.round(data.nutrition.calories)} / ${calGoal} kcal`
    : '—';
  const macroLine = data
    ? `P ${Math.round(data.nutrition.proteinG)}g · C ${Math.round(data.nutrition.carbsG)}g · F ${Math.round(data.nutrition.fatG)}g`
    : undefined;
  const sleepLine = data?.sleep ? minutesToHm(data.sleep.minutes) : 'Not logged';

  return (
    <ScrollView className="flex-1 bg-gray-50 dark:bg-neutral-950 px-3 pt-2 pb-24">
      <View className="flex-row items-center justify-between py-2">
        <View className="flex-1">
          <Text variant="headlineMedium">My Day Planner</Text>
          <Text variant="bodyMedium" style={{ opacity: 0.7 }}>
            {date}
          </Text>
        </View>
        <View style={{ width: 72, height: 72 }}>
          <LottieView source={lottieSource} autoPlay loop style={{ width: 72, height: 72 }} />
        </View>
      </View>

      <View className="flex-row flex-wrap gap-2 mb-3">
        <Button mode="outlined" onPress={() => setDate(dayjs(date).subtract(1, 'day').format('YYYY-MM-DD'))}>
          Previous day
        </Button>
        <Button mode="outlined" onPress={resetToToday}>
          Today
        </Button>
        <Button mode="outlined" onPress={() => setDate(dayjs(date).add(1, 'day').format('YYYY-MM-DD'))}>
          Next day
        </Button>
        <Button mode="contained-tonal" onPress={() => refetch()} loading={isPending}>
          Refresh
        </Button>
      </View>

      <SummaryCard index={0} title="Routine" value={taskLine} subtitle="Completed today" />
      <SummaryCard index={1} title="Water" value={waterLine} />
      <SummaryCard index={2} title="Steps" value={stepLine} />
      <SummaryCard index={3} title="Nutrition" value={calLine} subtitle={macroLine} />
      <SummaryCard index={4} title="Sleep" value={sleepLine} />

      <Link href="/modal" asChild>
        <Button mode="text" className="mt-2">
          Profile & goals
        </Button>
      </Link>
    </ScrollView>
  );
}
