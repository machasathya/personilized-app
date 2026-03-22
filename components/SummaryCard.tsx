import { Card, Text } from 'react-native-paper';
import Animated, { FadeInDown } from 'react-native-reanimated';

type Props = {
  title: string;
  value: string;
  subtitle?: string;
  index?: number;
};

export function SummaryCard({ title, value, subtitle, index = 0 }: Props) {
  return (
    <Animated.View entering={FadeInDown.delay(index * 60).springify()}>
      <Card mode="elevated" style={{ marginBottom: 10 }} className="mx-1">
        <Card.Content>
          <Text variant="labelLarge" style={{ opacity: 0.7 }}>
            {title}
          </Text>
          <Text variant="headlineSmall" style={{ marginTop: 4 }}>
            {value}
          </Text>
          {subtitle ? (
            <Text variant="bodySmall" style={{ marginTop: 4, opacity: 0.7 }}>
              {subtitle}
            </Text>
          ) : null}
        </Card.Content>
      </Card>
    </Animated.View>
  );
}
