import { useMemo } from 'react';
import { View } from 'react-native';
import { Text } from 'react-native-paper';
import { CartesianChart, Line } from 'victory-native';

import type { WeightLog } from '@/types';

type Datum = { i: number; kg: number };

export function WeightVictoryChart({ logs }: { logs: WeightLog[] }) {
  const data: Datum[] = useMemo(() => {
    const asc = [...logs].sort(
      (a, b) => new Date(a.localDate).getTime() - new Date(b.localDate).getTime()
    );
    return asc.map((w, idx) => ({ i: idx, kg: w.kg }));
  }, [logs]);

  if (data.length < 2) {
    return (
      <Text variant="bodyMedium" style={{ opacity: 0.6 }}>
        Add at least two weight entries to see the trend line.
      </Text>
    );
  }

  return (
    <View style={{ height: 220 }}>
      <CartesianChart data={data} xKey="i" yKeys={['kg']} domainPadding={{ left: 20, right: 20, top: 16, bottom: 16 }}>
        {({ points }) => <Line points={points.kg} color="#6750A4" strokeWidth={3} />}
      </CartesianChart>
    </View>
  );
}
