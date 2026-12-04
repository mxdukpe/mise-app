import { useSyncExternalStore } from 'react';

// Forcer l'état des écrans de données, en développement seulement (Réglages → Développement) : sert aux captures
// des cinq états et à la démo. Dans un build, __DEV__ est faux : rien ne peut être forcé. EXPO_PUBLIC_DEV_TOOLS=1
// l'active aussi dans la version web exportée qui sert aux captures automatisées (jamais dans le build de l'app).
export type ForcedState = 'loading' | 'empty' | 'error' | 'offline';

export const DEV_TOOLS = __DEV__ || process.env.EXPO_PUBLIC_DEV_TOOLS === '1';

let current: ForcedState | null = null;
const listeners = new Set<() => void>();

export function setForcedState(state: ForcedState | null) {
  if (!DEV_TOOLS) return;
  current = state;
  listeners.forEach((l) => l());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

// Aussi depuis la console du navigateur (version web en développement), pour les captures automatisées.
if (DEV_TOOLS) (globalThis as { __miseForce?: typeof setForcedState }).__miseForce = setForcedState;

export function useForcedState(): ForcedState | null {
  return useSyncExternalStore(subscribe, () => current, () => current);
}

// L'état affiché par un écran : l'état forcé s'il y en a un (sauf « hors ligne », qui garde le contenu), sinon le vrai.
export function applyForced<T extends string>(real: T, forced: ForcedState | null): T | 'loading' | 'empty' | 'error' {
  return forced && forced !== 'offline' ? forced : real;
}

// « Réessayer » sur un état forcé : on revient au vrai état avant de recharger.
export function retry(reload: () => void) {
  return () => {
    setForcedState(null);
    reload();
  };
}
