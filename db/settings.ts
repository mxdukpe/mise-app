import type { SQLiteDatabase } from 'expo-sqlite';
import { KeyValueStore } from '../features/settings/settings';

// La table `settings` vue comme un stockage clé-valeur, le contrat qu'attend features/settings.
export const settingsStore = (db: SQLiteDatabase): KeyValueStore => ({
  getItem: async (key) => (await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', [key]))?.value ?? null,
  setItem: async (key, value) => {
    await db.runAsync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [key, value]);
  },
});
