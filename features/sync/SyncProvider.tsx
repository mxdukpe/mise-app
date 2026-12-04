import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { useNetworkState } from 'expo-network';
import { useAuth } from '../auth/AuthProvider';
import { useCatalog } from '../catalog/CatalogProvider';
import { usePlanning } from '../planning/planningStore';
import { useSettings } from '../settings/SettingsProvider';
import { pendingCount, pull, push } from './sync';
import { useForcedState } from '../dev/forcedState';

// Toutes les 10 s, s'il y a des changements à envoyer.
const PUSH_EVERY = 10_000;

type SyncContextValue = { offline: boolean };
const SyncContext = createContext<SyncContextValue>({ offline: false });

// Quand synchroniser : à la connexion et au lancement, au retour du réseau, quand l'app revient au premier plan
// (récupérer puis envoyer), et toutes les 10 s s'il y a des changements (envoyer). Sans compte : rien.
export function SyncProvider({ children }: { children: React.ReactNode }) {
  const db = useSQLiteContext();
  const { session } = useAuth();
  const settings = useSettings();
  const catalog = useCatalog();
  const planning = usePlanning();
  const network = useNetworkState();
  const offline = network.isConnected === false || network.isInternetReachable === false;
  const userId = session?.user.id ?? null;
  const running = useRef(false);
  const [firstPullDone, setFirstPullDone] = useState(false);

  // Les contextes changent à chaque rendu : on garde la dernière version pour les relire après une récupération.
  const refreshers = useRef(() => {});
  useEffect(() => {
    refreshers.current = () => {
      settings.refresh();
      catalog.refresh();
      planning.refresh();
    };
  });

  const run = useCallback(
    async (withPull: boolean) => {
      if (!userId || running.current) return;
      running.current = true;
      try {
        if (withPull && (await pull(db))) refreshers.current();
        await push(db, userId);
      } catch {
        // Hors ligne ou serveur indisponible : les changements restent à envoyer, on réessaiera.
      } finally {
        running.current = false;
        if (withPull) setFirstPullDone(true);
      }
    },
    [db, userId],
  );

  useEffect(() => {
    run(true);
  }, [run]);

  useEffect(() => {
    if (!offline) run(true);
  }, [offline, run]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => state === 'active' && run(true));
    return () => sub.remove();
  }, [run]);

  useEffect(() => {
    const id = setInterval(async () => {
      if ((await pendingCount(db).catch(() => 0)) > 0) run(false);
    }, PUSH_EVERY);
    return () => clearInterval(id);
  }, [db, run]);

  // Connexion sur un téléphone sans réglages : on attend la première récupération avant d'afficher l'app, pour ne
  // pas montrer l'onboarding à un compte qui l'a déjà fait.
  const waiting = !!userId && !settings.settings && !firstPullDone;
  return <SyncContext.Provider value={{ offline }}>{waiting ? null : children}</SyncContext.Provider>;
}

export const useSync = () => useContext(SyncContext);

// Hors ligne pour l'interface : le vrai état du réseau, ou l'état forcé en développement.
export function useOffline() {
  const { offline } = useSync();
  const forced = useForcedState();
  return offline || forced === 'offline';
}
