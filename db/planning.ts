import type { SQLiteDatabase } from 'expo-sqlite';
import { IngredientId, Slot, WeekSummary } from '../data/model';
import { MealSlotData, WeekPlan, emptyWeek } from '../features/planning/week';

// Planning, cases cochées et historique du Bilan, par semaine (clé : date du lundi).

export async function loadWeek(db: SQLiteDatabase, weekStart: string): Promise<WeekPlan> {
  const rows = await db.getAllAsync<{ day: number; slot: Slot; recipe_id: string; prepared: number }>(
    'SELECT day, slot, recipe_id, prepared FROM meal_slot WHERE week_start = ?',
    [weekStart],
  );
  const plan = emptyWeek();
  return {
    meals: plan.meals.map((m) => {
      const row = rows.find((r) => r.day === m.day && r.slot === m.slot);
      return row ? { ...m, recipeId: row.recipe_id, prepared: !!row.prepared } : m;
    }),
  };
}

// Enregistre un créneau tel qu'il est : une ligne s'il a une recette, aucune s'il est vide.
export async function saveMeal(db: SQLiteDatabase, weekStart: string, meal: MealSlotData) {
  if (!meal.recipeId) {
    await db.runAsync('DELETE FROM meal_slot WHERE week_start = ? AND day = ? AND slot = ?', [weekStart, meal.day, meal.slot]);
    return;
  }
  await db.runAsync('INSERT OR REPLACE INTO meal_slot (week_start, day, slot, recipe_id, prepared) VALUES (?, ?, ?, ?, ?)', [
    weekStart,
    meal.day,
    meal.slot,
    meal.recipeId,
    meal.prepared ? 1 : 0,
  ]);
}

export async function saveWeek(db: SQLiteDatabase, weekStart: string, plan: WeekPlan) {
  await db.withTransactionAsync(async () => {
    for (const meal of plan.meals) await saveMeal(db, weekStart, meal);
  });
}

export async function loadChecks(db: SQLiteDatabase, weekStart: string): Promise<Record<IngredientId, boolean>> {
  const rows = await db.getAllAsync<{ ingredient_id: string; checked: number }>('SELECT ingredient_id, checked FROM shopping_check WHERE week_start = ?', [weekStart]);
  return Object.fromEntries(rows.map((r) => [r.ingredient_id, !!r.checked]));
}

export async function saveCheck(db: SQLiteDatabase, weekStart: string, id: IngredientId, checked: boolean) {
  await db.runAsync('INSERT OR REPLACE INTO shopping_check (week_start, ingredient_id, checked) VALUES (?, ?, ?)', [weekStart, id, checked ? 1 : 0]);
}

export async function loadHistory(db: SQLiteDatabase): Promise<WeekSummary[]> {
  const rows = await db.getAllAsync<{ week_start: string; planned: number; prepared: number; spent: number | null; budget: number; streak: number | null; demo: number }>(
    'SELECT * FROM week_history ORDER BY week_start',
  );
  return rows.map((r) => ({ weekStart: r.week_start, planned: r.planned, prepared: r.prepared, spent: r.spent, budget: r.budget, streak: r.streak, demo: !!r.demo }));
}

export async function saveSummary(db: SQLiteDatabase, s: WeekSummary) {
  await db.runAsync('INSERT OR REPLACE INTO week_history (week_start, planned, prepared, spent, budget, streak, demo) VALUES (?, ?, ?, ?, ?, ?, ?)', [
    s.weekStart,
    s.planned,
    s.prepared,
    s.spent,
    s.budget,
    s.streak,
    s.demo ? 1 : 0,
  ]);
}

// Semaines passées qui ont des repas mais pas encore de bilan : à résumer au lancement.
export async function weeksToArchive(db: SQLiteDatabase, currentWeek: string): Promise<string[]> {
  const rows = await db.getAllAsync<{ week_start: string }>(
    'SELECT DISTINCT week_start FROM meal_slot WHERE week_start < ? AND week_start NOT IN (SELECT week_start FROM week_history) ORDER BY week_start',
    [currentWeek],
  );
  return rows.map((r) => r.week_start);
}
