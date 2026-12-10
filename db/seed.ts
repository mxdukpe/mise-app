import type { SQLiteDatabase } from 'expo-sqlite';
import { DEMO_HISTORY, INGREDIENTS, RECIPES } from '../data/demo';
import { Recipe } from '../data/model';
import { addDays, startOfWeek, weekKey } from '../features/planning/week';
import { insertIngredient, loadIngredients, loadRecipes, saveRecipe } from './catalog';
import { EPOCH } from './epoch';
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

// Une recette de départ telle que la décrit data/demo.ts, pour savoir si celle du téléphone est à jour.
const content = (r: Recipe) =>
  JSON.stringify([r.name, r.time, r.servings, r.shape, r.tone, r.tags, r.steps, r.ingredients, r.image ?? null]);

// Met à jour les données de départ d'une base déjà créée, quand data/demo.ts change (migration 4 : les vraies
// recettes de la phase 2). Ajoute les ingrédients, prix et recettes qui manquent, et réécrit les recettes de départ
// restées telles quelles (jamais modifiées sur ce téléphone, ni récupérées modifiées depuis le compte). Une recette
// déjà à jour n'est pas touchée : un nouveau téléphone n'écrase pas les recettes modifiées sur un autre. Les
// déclencheurs de synchro restent actifs : ces changements partent vers Supabase comme les autres.
export async function refreshDemo(db: SQLiteDatabase) {
  const ingredients = await loadIngredients(db);
  for (const [id, ingredient] of Object.entries(INGREDIENTS)) {
    const mine = ingredients[id];
    if (!mine) {
      await insertIngredient(db, id, ingredient);
      continue;
    }
    for (const [shop, price] of Object.entries(ingredient.price)) {
      if (mine.price[shop as keyof typeof mine.price] == null) {
        await db.runAsync('INSERT INTO ingredient_price (ingredient_id, store, pack_price) VALUES (?, ?, ?)', [id, shop, price]);
      }
    }
  }
  const recipes = await loadRecipes(db);
  const untouched = new Set(
    (await db.getAllAsync<{ id: string }>('SELECT id FROM recipe WHERE updated_at = ?', [EPOCH])).map((r) => r.id),
  );
  for (const recipe of RECIPES) {
    const mine = recipes.find((r) => r.id === recipe.id);
    if (mine && (mine.source !== 'demarrage' || !untouched.has(recipe.id) || content(mine) === content(recipe))) continue;
    await saveRecipe(db, recipe);
  }
}
