// Règle de la synchro : la dernière modification gagne. Fonction pure, testée.

export type LocalState = { updatedAt: string; dirty: boolean } | null;
export type RemoteState = { updatedAt: string; deleted: boolean };

// keep : ne rien faire (la version du téléphone gagne, ou rien à changer) ;
// write : écrire la ligne en ligne sur le téléphone ; delete : supprimer la ligne du téléphone.
export type Decision = 'keep' | 'write' | 'delete';

const time = (iso: string) => {
  const t = Date.parse(iso);
  return Number.isNaN(t) ? 0 : t;
};

// `tombstoneAt` : date à laquelle la ligne a été supprimée sur le téléphone, pas encore envoyée.
export function decide(local: LocalState, remote: RemoteState, tombstoneAt: string | null = null): Decision {
  const r = time(remote.updatedAt);
  if (remote.deleted) {
    if (!local) return 'keep';
    return r >= time(local.updatedAt) ? 'delete' : 'keep';
  }
  if (tombstoneAt && time(tombstoneAt) >= r) return 'keep';
  if (!local) return 'write';
  const l = time(local.updatedAt);
  if (l > r) return 'keep';
  if (l === r && !local.dirty) return 'keep';
  return 'write';
}
