import type { SQLiteDatabase } from 'expo-sqlite';

const MIGRATION_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS schema_migrations (
  version INTEGER PRIMARY KEY NOT NULL
);

CREATE TABLE IF NOT EXISTS user_profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  height_cm REAL,
  sex TEXT,
  birth_year INTEGER,
  activity_level TEXT,
  daily_calorie_goal INTEGER,
  water_goal_ml INTEGER DEFAULT 2000,
  step_goal INTEGER DEFAULT 8000,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS task_templates (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  scheduled_time TEXT,
  period TEXT NOT NULL DEFAULT 'anytime',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY NOT NULL,
  template_id TEXT REFERENCES task_templates(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  scheduled_time TEXT,
  period TEXT NOT NULL DEFAULT 'anytime',
  completed_at TEXT,
  local_date TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_tasks_local_date ON tasks(local_date);

CREATE TABLE IF NOT EXISTS alarms (
  id TEXT PRIMARY KEY NOT NULL,
  label TEXT NOT NULL,
  hour INTEGER NOT NULL,
  minute INTEGER NOT NULL,
  repeat_rule TEXT NOT NULL DEFAULT '{}',
  enabled INTEGER NOT NULL DEFAULT 1,
  notification_id TEXT,
  next_fire_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS food_reference (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  calories_per_100g REAL NOT NULL,
  protein_g_per_100g REAL NOT NULL,
  carbs_g_per_100g REAL NOT NULL,
  fat_g_per_100g REAL NOT NULL,
  source TEXT
);

CREATE TABLE IF NOT EXISTS food_logs (
  id TEXT PRIMARY KEY NOT NULL,
  local_date TEXT NOT NULL,
  food_reference_id TEXT REFERENCES food_reference(id),
  food_name TEXT NOT NULL,
  grams REAL NOT NULL,
  calories REAL NOT NULL,
  protein_g REAL NOT NULL,
  carbs_g REAL NOT NULL,
  fat_g REAL NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_food_logs_date ON food_logs(local_date);

CREATE TABLE IF NOT EXISTS weight_logs (
  id TEXT PRIMARY KEY NOT NULL,
  local_date TEXT NOT NULL,
  kg REAL NOT NULL,
  note TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_weight_logs_date ON weight_logs(local_date);

CREATE TABLE IF NOT EXISTS water_logs (
  id TEXT PRIMARY KEY NOT NULL,
  local_date TEXT NOT NULL,
  ml INTEGER NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_water_logs_date ON water_logs(local_date);

CREATE TABLE IF NOT EXISTS sleep_logs (
  id TEXT PRIMARY KEY NOT NULL,
  local_date TEXT NOT NULL,
  minutes INTEGER NOT NULL,
  source TEXT NOT NULL DEFAULT 'manual',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sleep_logs_date ON sleep_logs(local_date);

CREATE TABLE IF NOT EXISTS step_snapshots (
  local_date TEXT PRIMARY KEY NOT NULL,
  steps INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);
`;

export async function runMigrations(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(MIGRATION_SQL);
  const row = await db.getFirstAsync<{ v: number | null }>(
    'SELECT MAX(version) as v FROM schema_migrations'
  );
  const current = row?.v ?? 0;
  if (current < 1) {
    await db.runAsync('INSERT INTO schema_migrations (version) VALUES (?)', [1]);
    await ensureDefaultProfile(db);
  }
}

async function ensureDefaultProfile(db: SQLiteDatabase): Promise<void> {
  const exists = await db.getFirstAsync<{ c: number }>(
    'SELECT COUNT(*) as c FROM user_profile WHERE id = 1'
  );
  if (exists && exists.c > 0) return;
  const now = new Date().toISOString();
  await db.runAsync(
    `INSERT INTO user_profile (id, water_goal_ml, step_goal, updated_at) VALUES (1, 2000, 8000, ?)`,
    [now]
  );
}
