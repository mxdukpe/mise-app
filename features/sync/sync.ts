import type { SQLiteDatabase } from 'expo-sqlite';
import { supabase } from '../../services/supabase';
import { decide } from './merge';
import { SYNC_TABLES, SyncTable, pkOf, remoteMatch, toLocal, toRemote } from './tables';

// Synchro entre SQLite et Supabase. Les écrans ne lisent que SQLite ; ici, on envoie ce qui a changé (dirty,
// sync_tombstone) et on récupère les données du compte. Règle : la dernière modification gagne (merge.ts).

type Row = Record<string, unknown>;

const byName = (name: string) => SYNC_TABLES.find((t) => t.name === name);
const whereKey = (t: SyncTable) => t.pk.map((c) => `${c} = ?`).join(' AND ');
const conflictColumns = (t: SyncTable) => (t.name === 'settings' ? 'user_id' : ['user_id', ...t.pk].join(','));
const isNetworkError = (e: { message?: string }) => /fetch|network|failed to connect/i.test(e.message ?? '');

// Écritures de la synchro elle-même, en une transaction courte, déclencheurs coupés (sync_flag). Limite connue : une
// écriture de l'app qui tomberait pile pendant ces quelques millisecondes ne serait pas marquée à envoyer (elle reste
// enregistrée sur le téléphone, et partira à sa prochaine modification). Une transaction exclusive éviterait ça, mais
// bloquerait les écritures de l'app pendant ce temps.
async function syncWrite(db: SQLiteDatabase, fn: (q: SQLiteDatabase) => Promise<void>) {
  await db.withTransactionAsync(async () => {
    await db.execAsync('INSERT INTO sync_flag (on_) VALUES (1)');
    try {
      await fn(db);
    } finally {
      await db.execAsync('DELETE FROM sync_flag');
    }
  });
}

// Nombre de changements pas encore envoyés.
export async function pendingCount(db: SQLiteDatabase) {
  let n = (await db.getFirstAsync<{ n: number }>('SELECT count(*) AS n FROM sync_tombstone'))?.n ?? 0;
  for (const t of SYNC_TABLES) n += (await db.getFirstAsync<{ n: number }>(`SELECT count(*) AS n FROM ${t.name} WHERE dirty = 1`))?.n ?? 0;
  return n;
}

// Envoie les lignes modifiées puis les suppressions. Une ligne refusée par le serveur (contrainte) reste à envoyer
// sans bloquer les autres ; une coupure réseau arrête tout, on réessaiera.
export async function push(db: SQLiteDatabase, userId: string) {
  for (const t of SYNC_TABLES) {
    const rows = await db.getAllAsync<Row>(`SELECT * FROM ${t.name} WHERE dirty = 1`);
    if (!rows.length) continue;
    const payload = rows.map((r) => toRemote(t, r, userId));
    let sent = rows;
    const { error } = await supabase.from(t.name).upsert(payload, { onConflict: conflictColumns(t) });
    if (error) {
      if (isNetworkError(error)) throw error;
      sent = [];
      for (const [i, row] of rows.entries()) {
        const one = await supabase.from(t.name).upsert(payload[i], { onConflict: conflictColumns(t) });
        if (one.error && isNetworkError(one.error)) throw one.error;
        if (!one.error) sent.push(row);
      }
    }
    // Propre seulement si la ligne n'a pas changé pendant l'envoi.
    await syncWrite(db, async (q) => {
      for (const r of sent) await q.runAsync(`UPDATE ${t.name} SET dirty = 0 WHERE ${whereKey(t)} AND updated_at = ?`, [...t.pk.map((c) => r[c] as string | number), r.updated_at as string]);
    });
  }

  const tombstones = await db.getAllAsync<{ tbl: string; pk: string; deleted_at: string }>('SELECT * FROM sync_tombstone');
  for (const tomb of tombstones) {
    const t = byName(tomb.tbl);
    if (!t) continue;
    const { error } = await supabase.from(t.name).update({ deleted: true, updated_at: tomb.deleted_at }).match(remoteMatch(t, JSON.parse(tomb.pk), userId));
    if (error && isNetworkError(error)) throw error;
    if (!error) await db.runAsync('DELETE FROM sync_tombstone WHERE tbl = ? AND pk = ? AND deleted_at = ?', [tomb.tbl, tomb.pk, tomb.deleted_at]);
  }
}

// Récupère toutes les lignes du compte (quelques centaines au plus) et les fusionne. Renvoie true si le téléphone a changé.
export async function pull(db: SQLiteDatabase) {
  const remote: Record<string, Row[]> = {};
  for (const t of SYNC_TABLES) {
    const { data, error } = await supabase.from(t.name).select('*');
    if (error) throw error;
    remote[t.name] = (data ?? []) as Row[];
  }

  let changed = false;
  await syncWrite(db, async (q) => {
    for (const t of SYNC_TABLES) {
      const local = new Map((await q.getAllAsync<Row>(`SELECT * FROM ${t.name}`)).map((r) => [pkOf(t, r), r]));
      const tombstones = new Map(
        (await q.getAllAsync<{ pk: string; deleted_at: string }>('SELECT pk, deleted_at FROM sync_tombstone WHERE tbl = ?', [t.name])).map((x) => [x.pk, x.deleted_at]),
      );
      for (const r of remote[t.name]) {
        const row = toLocal(t, r);
        const key = pkOf(t, row);
        const l = local.get(key);
        const decision = decide(
          l ? { updatedAt: String(l.updated_at), dirty: !!l.dirty } : null,
          { updatedAt: String(r.updated_at), deleted: !!r.deleted },
          tombstones.get(key) ?? null,
        );
        try {
          if (decision === 'write') {
            const cols = [...t.pk, ...t.columns];
            await q.runAsync(
              `INSERT INTO ${t.name} (${cols.join(', ')}, updated_at, dirty) VALUES (${cols.map(() => '?').join(', ')}, ?, 0)
               ON CONFLICT(${t.pk.join(', ')}) DO UPDATE SET ${t.columns.map((c) => `${c} = excluded.${c}`).join(', ')}, updated_at = excluded.updated_at, dirty = 0`,
              [...cols.map((c) => row[c] as string | number | null), String(r.updated_at)],
            );
            await q.runAsync('DELETE FROM sync_tombstone WHERE tbl = ? AND pk = ?', [t.name, key]);
            changed = true;
          } else if (decision === 'delete') {
            await q.runAsync(`DELETE FROM ${t.name} WHERE ${whereKey(t)}`, t.pk.map((c) => row[c] as string | number));
            changed = true;
          }
        } catch {
          // Ligne qui ne tient pas sur le téléphone (parent absent) : ignorée, elle reviendra à la prochaine synchro.
        }
      }
    }
  });
  return changed;
}
