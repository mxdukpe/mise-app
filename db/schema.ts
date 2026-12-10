import type { SQLiteDatabase } from 'expo-sqlite';
import { refreshDemo, seedDemo } from './seed';
import { SYNC_TABLES } from '../features/sync/tables';

import { EPOCH } from './epoch';

export { EPOCH };
// Maintenant, au format ISO de JavaScript (toISOString), pour comparer avec les dates de Supabase.
const NOW = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')";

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
    // Les données de départ ne sont plus chargées ici mais à la migration 4, une fois toutes les colonnes créées
    // (la recette a gagné une photo à la migration 3). Les bases déjà créées les ont reçues à cette étape.
  },
  // 2 : synchro avec Supabase. Chaque table suit ses changements (updated_at, dirty) par des déclencheurs ; une
  // suppression laisse une trace dans sync_tombstone, pour être envoyée. Quand la synchro écrit elle-même (ou à la
  // déconnexion), une ligne dans sync_flag coupe les déclencheurs. Les lignes déjà là sont datées de 1970 et à
  // envoyer : si le compte a des données plus récentes en ligne, elles gagnent.
  async (db) => {
    let sql = `
      CREATE TABLE sync_flag (on_ INTEGER);
      CREATE TABLE sync_tombstone (tbl TEXT NOT NULL, pk TEXT NOT NULL, deleted_at TEXT NOT NULL, PRIMARY KEY (tbl, pk));
      CREATE TABLE sync_state (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
    `;
    for (const t of SYNC_TABLES) {
      const pkNew = `json_array(${t.pk.map((c) => `NEW.${c}`).join(', ')})`;
      const pkOld = `json_array(${t.pk.map((c) => `OLD.${c}`).join(', ')})`;
      sql += `
        ALTER TABLE ${t.name} ADD COLUMN updated_at TEXT NOT NULL DEFAULT '${EPOCH}';
        ALTER TABLE ${t.name} ADD COLUMN dirty INTEGER NOT NULL DEFAULT 1;
        CREATE TRIGGER ${t.name}_sync_insert AFTER INSERT ON ${t.name} WHEN NOT EXISTS (SELECT 1 FROM sync_flag) BEGIN
          UPDATE ${t.name} SET dirty = 1, updated_at = ${NOW} WHERE rowid = NEW.rowid;
          DELETE FROM sync_tombstone WHERE tbl = '${t.name}' AND pk = ${pkNew};
        END;
        CREATE TRIGGER ${t.name}_sync_update AFTER UPDATE ON ${t.name} WHEN NOT EXISTS (SELECT 1 FROM sync_flag) BEGIN
          UPDATE ${t.name} SET dirty = 1, updated_at = ${NOW} WHERE rowid = NEW.rowid;
        END;
        CREATE TRIGGER ${t.name}_sync_delete AFTER DELETE ON ${t.name} WHEN NOT EXISTS (SELECT 1 FROM sync_flag) BEGIN
          INSERT OR REPLACE INTO sync_tombstone (tbl, pk, deleted_at) VALUES ('${t.name}', ${pkOld}, ${NOW});
        END;
      `;
    }
    await db.execAsync(sql);
  },
  // 3 : photo et page d'origine des recettes. ADD COLUMN ne déclenche pas les déclencheurs de synchro : les
  // recettes déjà là ne sont pas renvoyées pour rien.
  async (db) => {
    await db.execAsync(`
      ALTER TABLE recipe ADD COLUMN image TEXT;
      ALTER TABLE recipe ADD COLUMN source_url TEXT;
    `);
  },
  // 4 : vraies recettes de départ (quantités, étapes complètes), lasagnes et plats béninois, épicerie africaine.
  // Base neuve : chargement des données de départ, déclencheurs coupés (lignes datées de 1970, comme avant).
  // Base existante : mise à jour de ce qui manque ou n'a jamais été modifié.
  async (db) => {
    const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM ingredient');
    if (row?.n) return refreshDemo(db);
    await db.execAsync('INSERT INTO sync_flag (on_) VALUES (1)');
    await seedDemo(db, new Date());
    await db.execAsync('DELETE FROM sync_flag');
  },
  // 5 : petit-déjeuner et goûter (recettes et ingrédients). Une base neuve les a déjà reçus à l'étape 4.
  async (db) => {
    await refreshDemo(db);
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
