import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 300_000,
    },
  },
});

export const queryKeys = {
  tasks: (date: string) => ['tasks', date] as const,
  templates: () => ['taskTemplates'] as const,
  alarms: () => ['alarms'] as const,
  foodRef: () => ['foodReference'] as const,
  foodLogs: (date: string) => ['foodLogs', date] as const,
  nutritionTotals: (date: string) => ['nutritionTotals', date] as const,
  weightLogs: () => ['weightLogs'] as const,
  profile: () => ['profile'] as const,
  water: (date: string) => ['water', date] as const,
  sleep: (date: string) => ['sleep', date] as const,
  steps: (date: string) => ['steps', date] as const,
  dashboard: (date: string) => ['dashboard', date] as const,
};
