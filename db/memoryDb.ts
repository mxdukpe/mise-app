// Tests seulement : base SQLite en mémoire (node:sqlite, Node 22+) avec les méthodes d'expo-sqlite utilisées par db/.
import type { SQLiteDatabase } from 'expo-sqlite';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { DatabaseSync } = require('node:sqlite');

type Params = unknown[] | undefined;

export function memoryDb(): SQLiteDatabase {
  const d = new DatabaseSync(':memory:');
  const args = (p: Params) => (p ?? []).map((v) => (v === undefined ? null : v));
  const db = {
    execAsync: async (sql: string) => d.exec(sql),
    runAsync: async (sql: string, p?: unknown[]) => d.prepare(sql).run(...args(p)),
    getAllAsync: async (sql: string, p?: unknown[]) => d.prepare(sql).all(...args(p)),
    getFirstAsync: async (sql: string, p?: unknown[]) => d.prepare(sql).get(...args(p)) ?? null,
    withTransactionAsync: async (task: () => Promise<void>) => {
      d.exec('BEGIN');
      try {
        await task();
        d.exec('COMMIT');
      } catch (e) {
        d.exec('ROLLBACK');
        throw e;
      }
    },
  };
  return db as unknown as SQLiteDatabase;
}
