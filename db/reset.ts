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
  'sync_tombstone',
  'sync_state',
];

// À la déconnexion et à la suppression du compte : plus aucune donnée du compte sur le téléphone. La base repart
// comme au premier lancement (recettes et prix de démarrage, sans réglages : l'onboarding s'affichera).
// Les déclencheurs de synchro sont coupés (sync_flag) : vider le téléphone ne doit RIEN supprimer en ligne, et les
// données de démarrage gardent la date de 1970, pour que celles du compte gagnent à la prochaine connexion.
export async function resetLocalData(db: SQLiteDatabase) {
  await db.withTransactionAsync(async () => {
    await db.execAsync('INSERT INTO sync_flag (on_) VALUES (1)');
    for (const table of TABLES) await db.execAsync(`DELETE FROM ${table}`);
    await seedDemo(db, new Date());
    await db.execAsync('DELETE FROM sync_flag');
  });
}
