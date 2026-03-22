export type TaskPeriod = 'morning' | 'afternoon' | 'evening' | 'anytime';

export type TaskTemplate = {
  id: string;
  title: string;
  scheduledTime: string | null;
  period: TaskPeriod;
  sortOrder: number;
  createdAt: string;
};

export type Task = {
  id: string;
  templateId: string | null;
  title: string;
  scheduledTime: string | null;
  period: TaskPeriod;
  completedAt: string | null;
  localDate: string;
  sortOrder: number;
  createdAt: string;
};

export type AlarmRepeatRule = {
  /** 0 = Sunday … 6 = Saturday */
  weekdays: number[];
};

export type Alarm = {
  id: string;
  label: string;
  hour: number;
  minute: number;
  repeatRule: AlarmRepeatRule;
  enabled: boolean;
  notificationId: string | null;
  nextFireAt: string | null;
  createdAt: string;
};

export type FoodReference = {
  id: string;
  name: string;
  caloriesPer100g: number;
  proteinGPer100g: number;
  carbsGPer100g: number;
  fatGPer100g: number;
  source: string | null;
};

export type FoodLog = {
  id: string;
  localDate: string;
  foodReferenceId: string | null;
  foodName: string;
  grams: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  createdAt: string;
};

export type WeightLog = {
  id: string;
  localDate: string;
  kg: number;
  note: string | null;
  createdAt: string;
};

export type UserProfile = {
  id: 1;
  heightCm: number | null;
  sex: string | null;
  birthYear: number | null;
  activityLevel: string | null;
  dailyCalorieGoal: number | null;
  waterGoalMl: number;
  stepGoal: number;
  updatedAt: string;
};

export type WaterLog = {
  id: string;
  localDate: string;
  ml: number;
  createdAt: string;
};

export type SleepLog = {
  id: string;
  localDate: string;
  minutes: number;
  source: 'manual' | 'health_connect';
  createdAt: string;
};

export type StepSnapshot = {
  localDate: string;
  steps: number;
  updatedAt: string;
};
