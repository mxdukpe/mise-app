import type { SQLiteDatabase } from 'expo-sqlite';
import { seedDemo } from './seed';

export const DATABASE_NAME = 'mise.db';

// Migrations dans l'ordre : la n-ième fait passer `PRAGMA user_version` de n - 1 à n. On n'en modifie jamais une
// déjà livrée ; on en ajoute une nouvelle.
const MIGRATIONS: ((db: SQLiteDatabase) => Promise<void>)[] = [
  async (db) => {
    await db.execAsync(`
      CREATE TABLE settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);

      CREATE TABLE ingredient (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        recipe_name TEXT,
        aisle TEXT NOT NULL,
        unit TEXT NOT NULL,
        pack REAL NOT NULL,
        show TEXT
      );

      -- Prix de base d'un conditionnement, par enseigne.
      CREATE TABLE ingredient_price (
        ingredient_id TEXT NOT NULL REFERENCES ingredient(id),
        store TEXT NOT NULL,
        pack_price REAL NOT NULL,
        PRIMARY KEY (ingredient_id, store)
      );

      -- Étiquettes et étapes en JSON : elles se lisent et s'écrivent toujours avec la recette.
      CREATE TABLE recipe (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        time INTEGER NOT NULL,
        servings INTEGER NOT NULL,
        shape TEXT NOT NULL,
        tone TEXT NOT NULL,
        tags TEXT NOT NULL,
        steps TEXT NOT NULL,
        source TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE recipe_ingredient (
        recipe_id TEXT NOT NULL REFERENCES recipe(id) ON DELETE CASCADE,
        position INTEGER NOT NULL,
        ingredient_id TEXT NOT NULL REFERENCES ingredient(id),
        qty REAL NOT NULL,
        PRIMARY KEY (recipe_id, position)
      );

      -- Un repas planifié ; un créneau vide n'a pas de ligne.
      CREATE TABLE meal_slot (
        week_start TEXT NOT NULL,
        day INTEGER NOT NULL,
        slot TEXT NOT NULL,
        recipe_id TEXT NOT NULL REFERENCES recipe(id),
        prepared INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (week_start, day, slot)
      );

      -- Cases cochées de la liste de courses ; la liste elle-même est calculée, jamais enregistrée.
      CREATE TABLE shopping_check (
        week_start TEXT NOT NULL,
        ingredient_id TEXT NOT NULL,
        checked INTEGER NOT NULL,
        PRIMARY KEY (week_start, ingredient_id)
      );

      -- Prix corrigé en magasin, par conditionnement. « keep » : pour les prochaines listes ;
      -- « list » : pour la liste de la semaine \`week_start\` seulement.
      CREATE TABLE price_override (
        store TEXT NOT NULL,
        ingredient_id TEXT NOT NULL REFERENCES ingredient(id),
        pack_price REAL NOT NULL,
        scope TEXT NOT NULL CHECK (scope IN ('keep', 'list')),
        week_start TEXT,
        PRIMARY KEY (store, ingredient_id)
      );

      -- Bilan des semaines terminées ; \`demo\` = historique d'exemple du premier lancement.
      CREATE TABLE week_history (
        week_start TEXT PRIMARY KEY NOT NULL,
        planned INTEGER NOT NULL,
        prepared INTEGER NOT NULL,
        spent REAL,
        budget REAL NOT NULL,
        streak INTEGER,
        demo INTEGER NOT NULL DEFAULT 0
      );
    `);
    await seedDemo(db, new Date());
  },
];

// Ouvre la base au lancement (`SQLiteProvider` → `onInit`) : applique les migrations manquantes, chacune dans une transaction.
export async function migrate(db: SQLiteDatabase) {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  while (version < MIGRATIONS.length) {
    const step = MIGRATIONS[version];
    await db.withTransactionAsync(async () => {
      await step(db);
      await db.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
    version++;
  }
}
