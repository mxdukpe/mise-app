import type { SQLiteDatabase } from 'expo-sqlite';
import { DEMO_HISTORY, INGREDIENTS, RECIPES } from '../data/demo';
import { addDays, startOfWeek, weekKey } from '../features/planning/week';
import { insertIngredient, saveRecipe } from './catalog';
import { saveSummary } from './planning';

// Données de démonstration chargées une seule fois, à la création de la base : ingrédients et prix d'Aldi et
// d'Auchan, recettes de démarrage, historique du Bilan (les 4 semaines avant le premier lancement, marquées `demo`).
export async function seedDemo(db: SQLiteDatabase, today: Date) {
  for (const [id, ingredient] of Object.entries(INGREDIENTS)) await insertIngredient(db, id, ingredient);
  for (const recipe of RECIPES) await saveRecipe(db, recipe);
  const monday = startOfWeek(today);
  for (const [i, week] of DEMO_HISTORY.entries()) {
    await saveSummary(db, { ...week, weekStart: weekKey(addDays(monday, -7 * (DEMO_HISTORY.length - i))) });
  }
}
