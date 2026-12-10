import type { SQLiteDatabase } from 'expo-sqlite';
import { Ingredient, IngredientId, Recipe, StoreId } from '../data/model';
import { PriceOverrides, PriceScope, priceKey } from '../features/prices/prices';

// Ingrédients, recettes et prix corrigés.

type IngredientRow = { id: string; name: string; recipe_name: string | null; aisle: Ingredient['aisle']; unit: Ingredient['unit']; pack: number; show: Ingredient['show'] | null };
type RecipeRow = { id: string; name: string; time: number; servings: number; shape: Recipe['shape']; tone: Recipe['tone']; tags: string; steps: string; source: Recipe['source']; image: string | null; source_url: string | null };

export async function insertIngredient(db: SQLiteDatabase, id: IngredientId, i: Ingredient) {
  await db.runAsync('INSERT INTO ingredient (id, name, recipe_name, aisle, unit, pack, show) VALUES (?, ?, ?, ?, ?, ?, ?)', [
    id,
    i.name,
    i.recipeName ?? null,
    i.aisle,
    i.unit,
    i.pack,
    i.show ?? null,
  ]);
  for (const [store, price] of Object.entries(i.price)) {
    await db.runAsync('INSERT INTO ingredient_price (ingredient_id, store, pack_price) VALUES (?, ?, ?)', [id, store, price]);
  }
}

export async function loadIngredients(db: SQLiteDatabase): Promise<Record<IngredientId, Ingredient>> {
  const rows = await db.getAllAsync<IngredientRow>('SELECT * FROM ingredient');
  const prices = await db.getAllAsync<{ ingredient_id: string; store: StoreId; pack_price: number }>('SELECT * FROM ingredient_price');
  const out: Record<IngredientId, Ingredient> = {};
  for (const r of rows) {
    out[r.id] = {
      name: r.name,
      ...(r.recipe_name ? { recipeName: r.recipe_name } : {}),
      aisle: r.aisle,
      unit: r.unit,
      pack: r.pack,
      ...(r.show ? { show: r.show } : {}),
      price: { aldi: 0, auchan: 0 },
    };
  }
  for (const p of prices) if (out[p.ingredient_id]) out[p.ingredient_id].price[p.store] = p.pack_price;
  return out;
}

// Recettes du carnet, les plus récentes d'abord (une recette créée apparaît en tête, comme dans le prototype).
export async function loadRecipes(db: SQLiteDatabase): Promise<Recipe[]> {
  const rows = await db.getAllAsync<RecipeRow>('SELECT * FROM recipe ORDER BY created_at DESC, rowid ASC');
  const items = await db.getAllAsync<{ recipe_id: string; ingredient_id: string; qty: number }>(
    'SELECT recipe_id, ingredient_id, qty FROM recipe_ingredient ORDER BY recipe_id, position',
  );
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    time: r.time,
    servings: r.servings,
    shape: r.shape,
    tone: r.tone,
    tags: JSON.parse(r.tags),
    steps: JSON.parse(r.steps),
    source: r.source,
    ...(r.image ? { image: r.image } : {}),
    ...(r.source_url ? { sourceUrl: r.source_url } : {}),
    ingredients: items.filter((i) => i.recipe_id === r.id).map((i) => ({ id: i.ingredient_id, qty: i.qty })),
  }));
}

// Crée ou met à jour une recette et ses ingrédients. Les recettes de démarrage gardent une date commune,
// les nouvelles reçoivent l'heure de leur enregistrement.
export async function saveRecipe(db: SQLiteDatabase, r: Recipe) {
  const existing = await db.getFirstAsync<{ created_at: string }>('SELECT created_at FROM recipe WHERE id = ?', [r.id]);
  const createdAt = existing?.created_at ?? (r.source === 'demarrage' ? '0' : new Date().toISOString());
  await db.runAsync(
    // Mise à jour en place (pas de REPLACE) : un repas planifié pointe sur cette recette.
    `INSERT INTO recipe (id, name, time, servings, shape, tone, tags, steps, source, created_at, image, source_url)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET name = excluded.name, time = excluded.time, servings = excluded.servings, shape = excluded.shape,
       tone = excluded.tone, tags = excluded.tags, steps = excluded.steps, source = excluded.source, image = excluded.image,
       source_url = excluded.source_url`,
    [
      r.id, r.name, r.time, r.servings, r.shape, r.tone, JSON.stringify(r.tags), JSON.stringify(r.steps), r.source, createdAt,
      r.image ?? null, r.sourceUrl ?? null,
    ],
  );
  await db.runAsync('DELETE FROM recipe_ingredient WHERE recipe_id = ?', [r.id]);
  for (const [position, i] of r.ingredients.entries()) {
    await db.runAsync('INSERT INTO recipe_ingredient (recipe_id, position, ingredient_id, qty) VALUES (?, ?, ?, ?)', [r.id, position, i.id, i.qty]);
  }
}

// Prix gardés, et prix « pour cette liste » de la semaine en cours seulement.
export async function loadOverrides(db: SQLiteDatabase, weekStart: string): Promise<PriceOverrides> {
  const rows = await db.getAllAsync<{ store: StoreId; ingredient_id: string; pack_price: number; scope: 'keep' | 'list'; week_start: string | null }>(
    'SELECT * FROM price_override',
  );
  const overrides: PriceOverrides = { kept: {}, list: {} };
  for (const r of rows) {
    if (r.scope === 'keep') overrides.kept[priceKey(r.store, r.ingredient_id)] = r.pack_price;
    else if (r.week_start === weekStart) overrides.list[priceKey(r.store, r.ingredient_id)] = r.pack_price;
  }
  return overrides;
}

// Enregistre les corrections telles qu'elles sont en mémoire : la table suit exactement `overrides`.
export async function saveOverrides(db: SQLiteDatabase, overrides: PriceOverrides, weekStart: string) {
  const rows: [string, string, number, 'keep' | 'list', string | null][] = [];
  const add = (scope: PriceScope, k: string, price: number) => {
    const [store, id] = k.split(':');
    rows.push([store, id, price, scope === 'kept' ? 'keep' : 'list', scope === 'list' ? weekStart : null]);
  };
  for (const [k, p] of Object.entries(overrides.kept)) add('kept', k, p);
  for (const [k, p] of Object.entries(overrides.list)) add('list', k, p);
  await db.withTransactionAsync(async () => {
    await db.runAsync("DELETE FROM price_override WHERE scope = 'keep' OR week_start = ?", [weekStart]);
    for (const row of rows) {
      await db.runAsync('INSERT OR REPLACE INTO price_override (store, ingredient_id, pack_price, scope, week_start) VALUES (?, ?, ?, ?, ?)', row);
    }
  });
}
