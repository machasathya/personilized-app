import type { SQLiteDatabase } from 'expo-sqlite';

/** Per 100g — illustrative static data for offline nutrition logging */
const FOOD_ROWS: Array<{
  id: string;
  name: string;
  kcal: number;
  p: number;
  c: number;
  f: number;
}> = [
  { id: 'rice-white-boiled', name: 'White rice, boiled', kcal: 130, p: 2.7, c: 28, f: 0.3 },
  { id: 'chicken-breast', name: 'Chicken breast, grilled', kcal: 165, p: 31, c: 0, f: 3.6 },
  { id: 'egg-large', name: 'Egg, whole', kcal: 143, p: 13, c: 1.1, f: 9.5 },
  { id: 'oats-dry', name: 'Oats, rolled dry', kcal: 389, p: 17, c: 66, f: 7 },
  { id: 'banana', name: 'Banana', kcal: 89, p: 1.1, c: 23, f: 0.3 },
  { id: 'greek-yogurt', name: 'Greek yogurt, plain', kcal: 97, p: 9, c: 3.6, f: 5 },
  { id: 'broccoli', name: 'Broccoli, boiled', kcal: 35, p: 2.4, c: 7, f: 0.4 },
  { id: 'salmon', name: 'Salmon, baked', kcal: 206, p: 22, c: 0, f: 12 },
];

export async function seedFoodReferenceIfEmpty(db: SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ c: number }>(
    'SELECT COUNT(*) as c FROM food_reference'
  );
  if (row && row.c > 0) return;
  for (const r of FOOD_ROWS) {
    await db.runAsync(
      `INSERT INTO food_reference (id, name, calories_per_100g, protein_g_per_100g, carbs_g_per_100g, fat_g_per_100g, source)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [r.id, r.name, r.kcal, r.p, r.c, r.f, 'static-seed']
    );
  }
}
