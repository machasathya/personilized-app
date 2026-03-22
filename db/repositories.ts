import type { SQLiteDatabase } from 'expo-sqlite';
import type {
  Alarm,
  AlarmRepeatRule,
  FoodLog,
  FoodReference,
  Task,
  TaskPeriod,
  TaskTemplate,
  UserProfile,
  WeightLog,
  WaterLog,
  SleepLog,
} from '@/types';
import { createId } from '@/utils/id';

function rowTask(r: Record<string, unknown>): Task {
  return {
    id: String(r.id),
    templateId: r.template_id != null ? String(r.template_id) : null,
    title: String(r.title),
    scheduledTime: r.scheduled_time != null ? String(r.scheduled_time) : null,
    period: r.period as TaskPeriod,
    completedAt: r.completed_at != null ? String(r.completed_at) : null,
    localDate: String(r.local_date),
    sortOrder: Number(r.sort_order),
    createdAt: String(r.created_at),
  };
}

export async function syncTemplatesToDate(
  db: SQLiteDatabase,
  localDate: string
): Promise<void> {
  const templates = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM task_templates ORDER BY sort_order ASC'
  );
  const now = new Date().toISOString();
  for (const t of templates) {
    const tid = String(t.id);
    const existing = await db.getFirstAsync<{ c: number }>(
      'SELECT COUNT(*) as c FROM tasks WHERE template_id = ? AND local_date = ?',
      [tid, localDate]
    );
    if (existing && existing.c > 0) continue;
    await db.runAsync(
      `INSERT INTO tasks (id, template_id, title, scheduled_time, period, completed_at, local_date, sort_order, created_at)
       VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?)`,
      [
        createId(),
        tid,
        String(t.title),
        t.scheduled_time != null ? String(t.scheduled_time) : null,
        String(t.period),
        localDate,
        Number(t.sort_order),
        now,
      ]
    );
  }
}

export async function getTasksForDate(
  db: SQLiteDatabase,
  localDate: string
): Promise<Task[]> {
  const rows = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM tasks WHERE local_date = ? ORDER BY sort_order ASC, scheduled_time ASC',
    [localDate]
  );
  return rows.map(rowTask);
}

export async function addAdHocTask(
  db: SQLiteDatabase,
  input: {
    title: string;
    scheduledTime: string | null;
    period: TaskPeriod;
    localDate: string;
  }
): Promise<Task> {
  const id = createId();
  const now = new Date().toISOString();
  const sortRow = await db.getFirstAsync<{ m: number }>(
    'SELECT COALESCE(MAX(sort_order), -1) + 1 as m FROM tasks WHERE local_date = ?',
    [input.localDate]
  );
  const sortOrder = sortRow?.m ?? 0;
  await db.runAsync(
    `INSERT INTO tasks (id, template_id, title, scheduled_time, period, completed_at, local_date, sort_order, created_at)
     VALUES (?, NULL, ?, ?, ?, NULL, ?, ?, ?)`,
    [
      id,
      input.title,
      input.scheduledTime,
      input.period,
      input.localDate,
      sortOrder,
      now,
    ]
  );
  const row = await db.getFirstAsync<Record<string, unknown>>(
    'SELECT * FROM tasks WHERE id = ?',
    [id]
  );
  return rowTask(row!);
}

export async function setTaskCompleted(
  db: SQLiteDatabase,
  taskId: string,
  completed: boolean
): Promise<void> {
  const at = completed ? new Date().toISOString() : null;
  await db.runAsync('UPDATE tasks SET completed_at = ? WHERE id = ?', [at, taskId]);
}

export async function deleteTask(db: SQLiteDatabase, taskId: string): Promise<void> {
  await db.runAsync('DELETE FROM tasks WHERE id = ?', [taskId]);
}

export async function getTemplates(db: SQLiteDatabase): Promise<TaskTemplate[]> {
  const rows = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM task_templates ORDER BY sort_order ASC'
  );
  return rows.map((r) => ({
    id: String(r.id),
    title: String(r.title),
    scheduledTime: r.scheduled_time != null ? String(r.scheduled_time) : null,
    period: r.period as TaskPeriod,
    sortOrder: Number(r.sort_order),
    createdAt: String(r.created_at),
  }));
}

export async function addTemplate(
  db: SQLiteDatabase,
  input: { title: string; scheduledTime: string | null; period: TaskPeriod }
): Promise<TaskTemplate> {
  const id = createId();
  const now = new Date().toISOString();
  const sortRow = await db.getFirstAsync<{ m: number }>(
    'SELECT COALESCE(MAX(sort_order), -1) + 1 as m FROM task_templates'
  );
  const sortOrder = sortRow?.m ?? 0;
  await db.runAsync(
    `INSERT INTO task_templates (id, title, scheduled_time, period, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    [id, input.title, input.scheduledTime, input.period, sortOrder, now]
  );
  const row = await db.getFirstAsync<Record<string, unknown>>(
    'SELECT * FROM task_templates WHERE id = ?',
    [id]
  );
  return {
    id: String(row!.id),
    title: String(row!.title),
    scheduledTime: row!.scheduled_time != null ? String(row!.scheduled_time) : null,
    period: row!.period as TaskPeriod,
    sortOrder: Number(row!.sort_order),
    createdAt: String(row!.created_at),
  };
}

export async function deleteTemplate(db: SQLiteDatabase, templateId: string): Promise<void> {
  await db.runAsync('DELETE FROM task_templates WHERE id = ?', [templateId]);
}

function parseAlarm(r: Record<string, unknown>): Alarm {
  let repeat: AlarmRepeatRule = { weekdays: [] };
  try {
    const parsed = JSON.parse(String(r.repeat_rule)) as AlarmRepeatRule;
    if (parsed?.weekdays && Array.isArray(parsed.weekdays)) repeat = parsed;
  } catch {
    /* default */
  }
  return {
    id: String(r.id),
    label: String(r.label),
    hour: Number(r.hour),
    minute: Number(r.minute),
    repeatRule: repeat,
    enabled: Number(r.enabled) === 1,
    notificationId: r.notification_id != null ? String(r.notification_id) : null,
    nextFireAt: r.next_fire_at != null ? String(r.next_fire_at) : null,
    createdAt: String(r.created_at),
  };
}

export async function getAlarms(db: SQLiteDatabase): Promise<Alarm[]> {
  const rows = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM alarms ORDER BY hour ASC, minute ASC'
  );
  return rows.map(parseAlarm);
}

export async function upsertAlarm(
  db: SQLiteDatabase,
  alarm: Omit<Alarm, 'createdAt'> & { id?: string }
): Promise<Alarm> {
  const id = alarm.id ?? createId();
  const now = new Date().toISOString();
  const exists = await db.getFirstAsync<{ c: number }>(
    'SELECT COUNT(*) as c FROM alarms WHERE id = ?',
    [id]
  );
  const repeatJson = JSON.stringify(alarm.repeatRule);
  if (exists && exists.c > 0) {
    await db.runAsync(
      `UPDATE alarms SET label = ?, hour = ?, minute = ?, repeat_rule = ?, enabled = ?, notification_id = ?, next_fire_at = ? WHERE id = ?`,
      [
        alarm.label,
        alarm.hour,
        alarm.minute,
        repeatJson,
        alarm.enabled ? 1 : 0,
        alarm.notificationId,
        alarm.nextFireAt,
        id,
      ]
    );
  } else {
    await db.runAsync(
      `INSERT INTO alarms (id, label, hour, minute, repeat_rule, enabled, notification_id, next_fire_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        alarm.label,
        alarm.hour,
        alarm.minute,
        repeatJson,
        alarm.enabled ? 1 : 0,
        alarm.notificationId,
        alarm.nextFireAt,
        now,
      ]
    );
  }
  const row = await db.getFirstAsync<Record<string, unknown>>(
    'SELECT * FROM alarms WHERE id = ?',
    [id]
  );
  return parseAlarm(row!);
}

export async function updateAlarmMeta(
  db: SQLiteDatabase,
  id: string,
  meta: { notificationId: string | null; nextFireAt: string | null }
): Promise<void> {
  await db.runAsync(
    'UPDATE alarms SET notification_id = ?, next_fire_at = ? WHERE id = ?',
    [meta.notificationId, meta.nextFireAt, id]
  );
}

export async function deleteAlarm(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM alarms WHERE id = ?', [id]);
}

export async function getFoodReference(db: SQLiteDatabase): Promise<FoodReference[]> {
  const rows = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM food_reference ORDER BY name ASC'
  );
  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    caloriesPer100g: Number(r.calories_per_100g),
    proteinGPer100g: Number(r.protein_g_per_100g),
    carbsGPer100g: Number(r.carbs_g_per_100g),
    fatGPer100g: Number(r.fat_g_per_100g),
    source: r.source != null ? String(r.source) : null,
  }));
}

export async function addFoodLog(
  db: SQLiteDatabase,
  input: {
    localDate: string;
    foodReferenceId: string | null;
    foodName: string;
    grams: number;
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
  }
): Promise<void> {
  const id = createId();
  const now = new Date().toISOString();
  await db.runAsync(
    `INSERT INTO food_logs (id, local_date, food_reference_id, food_name, grams, calories, protein_g, carbs_g, fat_g, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.localDate,
      input.foodReferenceId,
      input.foodName,
      input.grams,
      input.calories,
      input.proteinG,
      input.carbsG,
      input.fatG,
      now,
    ]
  );
}

export async function getFoodLogsForDate(
  db: SQLiteDatabase,
  localDate: string
): Promise<FoodLog[]> {
  const rows = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM food_logs WHERE local_date = ? ORDER BY created_at DESC',
    [localDate]
  );
  return rows.map((r) => ({
    id: String(r.id),
    localDate: String(r.local_date),
    foodReferenceId: r.food_reference_id != null ? String(r.food_reference_id) : null,
    foodName: String(r.food_name),
    grams: Number(r.grams),
    calories: Number(r.calories),
    proteinG: Number(r.protein_g),
    carbsG: Number(r.carbs_g),
    fatG: Number(r.fat_g),
    createdAt: String(r.created_at),
  }));
}

export async function getNutritionTotalsForDate(
  db: SQLiteDatabase,
  localDate: string
): Promise<{ calories: number; proteinG: number; carbsG: number; fatG: number }> {
  const row = await db.getFirstAsync<Record<string, unknown>>(
    `SELECT 
      COALESCE(SUM(calories), 0) as calories,
      COALESCE(SUM(protein_g), 0) as protein_g,
      COALESCE(SUM(carbs_g), 0) as carbs_g,
      COALESCE(SUM(fat_g), 0) as fat_g
     FROM food_logs WHERE local_date = ?`,
    [localDate]
  );
  return {
    calories: Number(row?.calories ?? 0),
    proteinG: Number(row?.protein_g ?? 0),
    carbsG: Number(row?.carbs_g ?? 0),
    fatG: Number(row?.fat_g ?? 0),
  };
}

export async function addWeightLog(
  db: SQLiteDatabase,
  input: { localDate: string; kg: number; note: string | null }
): Promise<WeightLog> {
  const id = createId();
  const now = new Date().toISOString();
  await db.runAsync(
    'INSERT INTO weight_logs (id, local_date, kg, note, created_at) VALUES (?, ?, ?, ?, ?)',
    [id, input.localDate, input.kg, input.note, now]
  );
  const row = await db.getFirstAsync<Record<string, unknown>>(
    'SELECT * FROM weight_logs WHERE id = ?',
    [id]
  );
  return {
    id: String(row!.id),
    localDate: String(row!.local_date),
    kg: Number(row!.kg),
    note: row!.note != null ? String(row!.note) : null,
    createdAt: String(row!.created_at),
  };
}

export async function getWeightLogs(db: SQLiteDatabase, limit = 90): Promise<WeightLog[]> {
  const rows = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM weight_logs ORDER BY local_date DESC, created_at DESC LIMIT ?',
    [limit]
  );
  return rows.map((r) => ({
    id: String(r.id),
    localDate: String(r.local_date),
    kg: Number(r.kg),
    note: r.note != null ? String(r.note) : null,
    createdAt: String(r.created_at),
  }));
}

export async function getProfile(db: SQLiteDatabase): Promise<UserProfile | null> {
  const r = await db.getFirstAsync<Record<string, unknown>>(
    'SELECT * FROM user_profile WHERE id = 1'
  );
  if (!r) return null;
  return {
    id: 1,
    heightCm: r.height_cm != null ? Number(r.height_cm) : null,
    sex: r.sex != null ? String(r.sex) : null,
    birthYear: r.birth_year != null ? Number(r.birth_year) : null,
    activityLevel: r.activity_level != null ? String(r.activity_level) : null,
    dailyCalorieGoal: r.daily_calorie_goal != null ? Number(r.daily_calorie_goal) : null,
    waterGoalMl: Number(r.water_goal_ml ?? 2000),
    stepGoal: Number(r.step_goal ?? 8000),
    updatedAt: String(r.updated_at),
  };
}

export async function saveProfile(
  db: SQLiteDatabase,
  patch: Partial<
    Omit<UserProfile, 'id' | 'updatedAt'> & {
      heightCm: number | null;
      dailyCalorieGoal: number | null;
    }
  >
): Promise<void> {
  const now = new Date().toISOString();
  const cur = await getProfile(db);
  const merged = {
    height_cm: patch.heightCm !== undefined ? patch.heightCm : cur?.heightCm ?? null,
    sex: patch.sex !== undefined ? patch.sex : cur?.sex ?? null,
    birth_year: patch.birthYear !== undefined ? patch.birthYear : cur?.birthYear ?? null,
    activity_level:
      patch.activityLevel !== undefined ? patch.activityLevel : cur?.activityLevel ?? null,
    daily_calorie_goal:
      patch.dailyCalorieGoal !== undefined
        ? patch.dailyCalorieGoal
        : cur?.dailyCalorieGoal ?? null,
    water_goal_ml:
      patch.waterGoalMl !== undefined ? patch.waterGoalMl : cur?.waterGoalMl ?? 2000,
    step_goal: patch.stepGoal !== undefined ? patch.stepGoal : cur?.stepGoal ?? 8000,
  };
  await db.runAsync(
    `UPDATE user_profile SET
      height_cm = ?, sex = ?, birth_year = ?, activity_level = ?,
      daily_calorie_goal = ?, water_goal_ml = ?, step_goal = ?, updated_at = ?
     WHERE id = 1`,
    [
      merged.height_cm,
      merged.sex,
      merged.birth_year,
      merged.activity_level,
      merged.daily_calorie_goal,
      merged.water_goal_ml,
      merged.step_goal,
      now,
    ]
  );
}

export async function addWaterLog(
  db: SQLiteDatabase,
  localDate: string,
  ml: number
): Promise<void> {
  const id = createId();
  const now = new Date().toISOString();
  await db.runAsync(
    'INSERT INTO water_logs (id, local_date, ml, created_at) VALUES (?, ?, ?, ?)',
    [id, localDate, ml, now]
  );
}

export async function getWaterTotalForDate(
  db: SQLiteDatabase,
  localDate: string
): Promise<number> {
  const row = await db.getFirstAsync<{ s: number }>(
    'SELECT COALESCE(SUM(ml), 0) as s FROM water_logs WHERE local_date = ?',
    [localDate]
  );
  return Number(row?.s ?? 0);
}

export async function getWaterLogsForDate(
  db: SQLiteDatabase,
  localDate: string
): Promise<WaterLog[]> {
  const rows = await db.getAllAsync<Record<string, unknown>>(
    'SELECT * FROM water_logs WHERE local_date = ? ORDER BY created_at DESC',
    [localDate]
  );
  return rows.map((r) => ({
    id: String(r.id),
    localDate: String(r.local_date),
    ml: Number(r.ml),
    createdAt: String(r.created_at),
  }));
}

export async function upsertSleepLog(
  db: SQLiteDatabase,
  input: { localDate: string; minutes: number; source: 'manual' | 'health_connect' }
): Promise<void> {
  const existing = await db.getFirstAsync<{ id: string }>(
    'SELECT id FROM sleep_logs WHERE local_date = ? AND source = ?',
    [input.localDate, input.source]
  );
  const now = new Date().toISOString();
  if (existing) {
    await db.runAsync(
      'UPDATE sleep_logs SET minutes = ?, created_at = ? WHERE id = ?',
      [input.minutes, now, existing.id]
    );
  } else {
    const id = createId();
    await db.runAsync(
      'INSERT INTO sleep_logs (id, local_date, minutes, source, created_at) VALUES (?, ?, ?, ?, ?)',
      [id, input.localDate, input.minutes, input.source, now]
    );
  }
}

export async function getSleepForDate(
  db: SQLiteDatabase,
  localDate: string
): Promise<SleepLog | null> {
  const row = await db.getFirstAsync<Record<string, unknown>>(
    'SELECT * FROM sleep_logs WHERE local_date = ? ORDER BY created_at DESC LIMIT 1',
    [localDate]
  );
  if (!row) return null;
  return {
    id: String(row.id),
    localDate: String(row.local_date),
    minutes: Number(row.minutes),
    source: row.source as SleepLog['source'],
    createdAt: String(row.created_at),
  };
}

export async function setStepSnapshot(
  db: SQLiteDatabase,
  localDate: string,
  steps: number
): Promise<void> {
  const now = new Date().toISOString();
  await db.runAsync(
    `INSERT INTO step_snapshots (local_date, steps, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(local_date) DO UPDATE SET steps = excluded.steps, updated_at = excluded.updated_at`,
    [localDate, steps, now]
  );
}

export async function getStepSnapshot(
  db: SQLiteDatabase,
  localDate: string
): Promise<number> {
  const row = await db.getFirstAsync<{ steps: number }>(
    'SELECT steps FROM step_snapshots WHERE local_date = ?',
    [localDate]
  );
  return Number(row?.steps ?? 0);
}

export async function getTaskProgressForDate(
  db: SQLiteDatabase,
  localDate: string
): Promise<{ done: number; total: number }> {
  const row = await db.getFirstAsync<Record<string, unknown>>(
    `SELECT 
      COUNT(*) as total,
      SUM(CASE WHEN completed_at IS NOT NULL THEN 1 ELSE 0 END) as done
     FROM tasks WHERE local_date = ?`,
    [localDate]
  );
  return {
    total: Number(row?.total ?? 0),
    done: Number(row?.done ?? 0),
  };
}
