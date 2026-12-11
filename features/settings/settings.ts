import { Slot, StoreId } from '../../data/model';

import { SLOTS } from '../planning/week';
import type { Period } from '../planning/period';

// Préférences proposées. Chacun peut aussi écrire les siennes (Réglages › Préférences alimentaires) : une préférence
// est donc un texte libre, et ces sept-là sont seulement les suggestions.
export const PREFERENCES = ['Végétarien', 'Riche en protéines', 'Plus léger', 'Sans porc', 'Sans lactose', 'Halal', 'Sans gluten'] as const;
export type Preference = string;
export const PREFERENCE_MAX = 40; // caractères d'une préférence écrite à la main

// Le budget se règle par pas de 5 € avec − et +, ou se tape au clavier (au-delà de 200 € si besoin).
export const BUDGET = { min: 5, max: 2999, step: 5, presets: [30, 40, 50, 60] } as const;
export const clampBudget = (n: number) => Math.max(BUDGET.min, Math.min(BUDGET.max, Math.round(n)));
export const PORTIONS = { min: 1, max: 8 } as const;

export type ThemeMode = 'system' | 'light' | 'dark';

export type OnboardingAnswers = {
  // Budget de la période choisie : par semaine, ou par mois quand `period` vaut 'month'. Le nom vient de la version où
  // tout se faisait à la semaine ; il est gardé pour les réglages déjà enregistrés et synchronisés.
  weeklyBudget: number;
  period?: Period; // 'week' si absent
  slots: Slot[];
  preferences: Preference[];
  customPreferences?: string[]; // préférences ajoutées à la main, proposées à côté des suggestions
  stores: StoreId[];
  nearbyStores: boolean;
  portions?: number; // choisi à l'accueil ; sinon la valeur par défaut des réglages
};

export type Settings = OnboardingAnswers & {
  currentStore: StoreId; // magasin de la liste : ses prix servent à toute l'app
  homeStore: string | null; // magasin proche choisi avec « Faire mes courses ici »
  onboardingDone: boolean;
  themeMode: ThemeMode;
  portions: number; // portions par repas : toutes les recettes, la liste de courses et le budget suivent ce nombre
  // Rappels : le choix est enregistré, rien n'est programmé pour l'instant.
  notifications: { sunday: boolean; cooking: boolean };
};

// Valeurs proposées à l'ouverture de l'onboarding, et enregistrées par « Passer ».
export const DEFAULT_ANSWERS: OnboardingAnswers = {
  weeklyBudget: 40,
  period: 'week',
  slots: ['matin', 'midi', 'gouter', 'soir'],
  preferences: [],
  stores: ['aldi', 'auchan'],
  nearbyStores: true,
};

export const DEFAULT_PORTIONS = 2;

// Réglages qui ne viennent pas de l'onboarding, avec les valeurs par défaut du prototype.
const DEFAULT_EXTRAS = {
  homeStore: null,
  themeMode: 'system' as ThemeMode,
  portions: DEFAULT_PORTIONS,
  notifications: { sunday: true, cooking: false },
};

// Le même contrat qu'un stockage clé-valeur : l'app passe la table `settings` de SQLite, les tests un stockage en mémoire.
export type KeyValueStore = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
};

const KEY = 'settings';

export const stepBudget = (budget: number, direction: 1 | -1) =>
  Math.max(BUDGET.min, Math.min(BUDGET.max, budget + direction * BUDGET.step));

export const stepPortions = (portions: number, direction: 1 | -1) =>
  Math.max(PORTIONS.min, Math.min(PORTIONS.max, portions + direction));

export async function saveSettings(store: KeyValueStore, settings: Settings): Promise<Settings> {
  await store.setItem(KEY, JSON.stringify(settings));
  return settings;
}

export function saveAnswers(store: KeyValueStore, answers: OnboardingAnswers): Promise<Settings> {
  return saveSettings(store, {
    ...DEFAULT_EXTRAS,
    ...answers,
    // Aldi reste le magasin courant s'il est choisi, comme dans le prototype.
    currentStore: answers.stores.includes('aldi') ? 'aldi' : answers.stores[0],
    onboardingDone: true,
  });
}

export const skipOnboarding = (store: KeyValueStore) => saveAnswers(store, DEFAULT_ANSWERS);

// Les réglages enregistrés par une version précédente reçoivent les valeurs par défaut des nouveaux champs.
export async function loadSettings(store: KeyValueStore): Promise<Settings | null> {
  const raw = await store.getItem(KEY);
  return raw ? { ...DEFAULT_EXTRAS, ...(JSON.parse(raw) as Partial<Settings>) } as Settings : null;
}

// Repas planifiés : petit-déj, midi, goûter, dîner, au choix, au moins un.
export function toggleSlot(slots: readonly Slot[], slot: Slot): Slot[] {
  const next = slots.includes(slot) ? slots.filter((s) => s !== slot) : [...slots, slot];
  return next.length ? SLOTS.filter((s) => next.includes(s)) : [...slots];
}

// Préférence écrite à la main : espaces en trop retirés, première lettre en capitale, doublon (sans accents ni
// casse) refusé. null : rien à ajouter.
const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function cleanPreference(text: string, existing: readonly string[]): string | null {
  const value = text.replace(/\s+/g, ' ').trim().slice(0, PREFERENCE_MAX);
  if (!value) return null;
  const label = value[0].toUpperCase() + value.slice(1);
  return existing.some((p) => fold(p) === fold(label)) ? null : label;
}

// Ajouter ou retirer un de ses magasins. Il en faut au moins un pour calculer les prix : retirer le dernier est refusé (null).
// Si le magasin de la liste est retiré, la liste passe au magasin restant.
export function withStore(settings: Settings, store: StoreId, on: boolean): Settings | null {
  const stores = on ? [...new Set([...settings.stores, store])] : settings.stores.filter((s) => s !== store);
  if (!stores.length) return null;
  return { ...settings, stores, currentStore: stores.includes(settings.currentStore) ? settings.currentStore : stores[0] };
}
