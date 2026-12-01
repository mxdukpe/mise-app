import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useSQLiteContext } from 'expo-sqlite';
import { settingsStore } from '../../db/settings';
import { OnboardingAnswers, Settings, loadSettings, saveAnswers, saveSettings, skipOnboarding } from './settings';

export type LoadStatus = 'loading' | 'ready' | 'error';

type SettingsContextValue = {
  status: LoadStatus;
  settings: Settings | null; // null tant que l'onboarding n'est pas terminé
  finish: (answers: OnboardingAnswers) => Promise<void>;
  skip: () => Promise<void>;
  update: (change: (s: Settings) => Settings) => void;
  reload: () => void;
  refresh: () => void; // relit la base sans écran de chargement (après une synchro)
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

// Réglages enregistrés dans la table `settings` de SQLite, lus une fois au lancement.
export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const db = useSQLiteContext();
  const store = useMemo(() => settingsStore(db), [db]);
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [settings, setSettings] = useState<Settings | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    loadSettings(store)
      .then((s) => {
        if (!active) return;
        setSettings(s);
        setStatus('ready');
      })
      .catch(() => active && setStatus('error'));
    return () => {
      active = false;
    };
  }, [store, attempt]);

  // Changement immédiat à l'écran, puis enregistrement.
  const update = useCallback(
    (change: (s: Settings) => Settings) => {
      if (!settings) return;
      const next = change(settings);
      setSettings(next);
      saveSettings(store, next).catch(() => setStatus('error'));
    },
    [store, settings],
  );

  const value = useMemo<SettingsContextValue>(
    () => ({
      status,
      settings,
      finish: async (answers) => setSettings(await saveAnswers(store, answers)),
      skip: async () => setSettings(await skipOnboarding(store)),
      update,
      reload: () => {
        setStatus('loading');
        setAttempt((n) => n + 1);
      },
      refresh: () => setAttempt((n) => n + 1),
    }),
    [status, settings, store, update],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings doit être utilisé à l’intérieur de <SettingsProvider>.');
  return ctx;
}
