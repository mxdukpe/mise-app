// Tables synchronisées entre SQLite (téléphone) et Postgres (Supabase), dans l'ordre des clés étrangères :
// les parents avant les enfants. Même nom de colonnes des deux côtés, sauf `settings` (clé-valeur sur le
// téléphone, une ligne par compte en ligne) ; les booléens sont 0 / 1 en SQLite, les listes du JSON en texte.

export type SyncTable = {
  name: string;
  pk: string[]; // clé primaire sur le téléphone (sans user_id)
  columns: string[]; // colonnes de données, hors clé, updated_at, dirty
  booleans?: string[];
  json?: string[];
};

export const SYNC_TABLES: SyncTable[] = [
  { name: 'settings', pk: ['key'], columns: ['value'] },
  { name: 'ingredient', pk: ['id'], columns: ['name', 'recipe_name', 'aisle', 'unit', 'pack', 'show'] },
  { name: 'ingredient_price', pk: ['ingredient_id', 'store'], columns: ['pack_price'] },
  { name: 'recipe', pk: ['id'], columns: ['name', 'time', 'servings', 'shape', 'tone', 'tags', 'steps', 'source', 'created_at', 'image', 'source_url'], json: ['tags', 'steps'] },
  { name: 'recipe_ingredient', pk: ['recipe_id', 'position'], columns: ['ingredient_id', 'qty'] },
  { name: 'meal_slot', pk: ['week_start', 'day', 'slot'], columns: ['recipe_id', 'prepared'], booleans: ['prepared'] },
  { name: 'shopping_check', pk: ['week_start', 'ingredient_id'], columns: ['checked'], booleans: ['checked'] },
  { name: 'price_override', pk: ['store', 'ingredient_id'], columns: ['pack_price', 'scope', 'week_start'] },
  { name: 'week_history', pk: ['week_start'], columns: ['planned', 'prepared', 'spent', 'budget', 'streak', 'demo'], booleans: ['demo'] },
];

export const SETTINGS_KEY = 'settings';

type Row = Record<string, unknown>;

// Ligne du téléphone → ligne en ligne (pour l'envoi).
export function toRemote(table: SyncTable, row: Row, userId: string): Row {
  if (table.name === 'settings') return { user_id: userId, value: JSON.parse(String(row.value)), updated_at: row.updated_at, deleted: false };
  const out: Row = { user_id: userId, updated_at: row.updated_at, deleted: false };
  for (const c of [...table.pk, ...table.columns]) {
    let v = row[c];
    if (table.booleans?.includes(c)) v = !!v;
    if (table.json?.includes(c) && typeof v === 'string') v = JSON.parse(v);
    out[c] = v;
  }
  return out;
}

// Ligne en ligne → ligne du téléphone (pour la récupération), sans updated_at ni dirty.
export function toLocal(table: SyncTable, remote: Row): Row {
  if (table.name === 'settings') return { key: SETTINGS_KEY, value: JSON.stringify(remote.value) };
  const out: Row = {};
  for (const c of [...table.pk, ...table.columns]) {
    let v = remote[c];
    if (table.booleans?.includes(c)) v = v ? 1 : 0;
    if (table.json?.includes(c)) v = JSON.stringify(v ?? []);
    out[c] = v ?? null;
  }
  return out;
}

// Clé d'une ligne, sur le téléphone, sous la forme stockée dans `sync_tombstone` : un tableau JSON.
export const pkOf = (table: SyncTable, row: Row) => JSON.stringify(table.pk.map((c) => row[c]));

// Filtre de la ligne en ligne correspondant à une clé du téléphone (settings : la ligne du compte).
export function remoteMatch(table: SyncTable, pk: unknown[], userId: string): Row {
  if (table.name === 'settings') return { user_id: userId };
  return Object.fromEntries([['user_id', userId], ...table.pk.map((c, i) => [c, pk[i]])]);
}
