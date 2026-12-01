import type { SQLiteDatabase } from 'expo-sqlite';
import { seedDemo } from './seed';

// Tables de mise.db, enfants avant parents (clés étrangères activées).
const TABLES = [
  'recipe_ingredient',
  'meal_slot',
  'shopping_check',
  'price_override',
  'week_history',
  'ingredient_price',
  'recipe',
  'ingredient',
  'settings',
];

// À la déconnexion et à la suppression du compte : plus aucune donnée du compte sur le téléphone. La base repart
// comme au premier lancement (recettes et prix de démarrage, sans réglages : l'onboarding s'affichera).
export async function resetLocalData(db: SQLiteDatabase) {
  await db.withTransactionAsync(async () => {
    for (const table of TABLES) await db.execAsync(`DELETE FROM ${table}`);
    await seedDemo(db, new Date());
  });
}
