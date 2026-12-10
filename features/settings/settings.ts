import { Slot, StoreId } from '../../data/model';

export const PREFERENCES = ['Végétarien', 'Riche en protéines', 'Plus léger', 'Sans porc', 'Sans lactose', 'Halal', 'Sans gluten'] as const;
export type Preference = (typeof PREFERENCES)[number];

export const BUDGET = { min: 10, max: 200, step: 5, presets: [30, 40, 50, 60] } as const;
export const PORTIONS = { min: 1, max: 8 } as const;

export type ThemeMode = 'system' | 'light' | 'dark';

export type OnboardingAnswers = {
  weeklyBudget: number;
  slots: Slot[];
  preferences: Preference[];
  stores: StoreId[];
  nearbyStores: boolean;
};

export type Settings = OnboardingAnswers & {
  currentStore: StoreId; // magasin de la liste : ses prix servent à toute l'app
  homeStore: string | null; // magasin proche choisi avec « Faire mes courses ici »
  onboardingDone: boolean;
  themeMode: ThemeMode;
  portions: number; // portions proposées pour une nouvelle recette
  // Rappels : le choix est enregistré, rien n'est programmé pour l'instant.
  notifications: { sunday: boolean; cooking: boolean };
};

// Valeurs proposées à l'ouverture de l'onboarding, et enregistrées par « Passer ».
export const DEFAULT_ANSWERS: OnboardingAnswers = {
  weeklyBudget: 40,
  slots: ['midi', 'soir'],
  preferences: ['Végétarien'],
  stores: ['aldi', 'auchan'],
  nearbyStores: true,
};

// Réglages qui ne viennent pas de l'onboarding, avec les valeurs par défaut du prototype.
const DEFAULT_EXTRAS = {
  homeStore: null,
  themeMode: 'system' as ThemeMode,
  portions: 2,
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

// Repas planifiés (« Midi », « Soir », « Les deux ») : au moins un créneau.
export type MealsChoice = 'midi' | 'soir' | 'both';
export const mealsChoice = (slots: Slot[]): MealsChoice => (slots.length === 2 ? 'both' : slots[0]);
export const slotsOf = (choice: MealsChoice): Slot[] => (choice === 'both' ? ['midi', 'soir'] : [choice]);

// Ajouter ou retirer un de ses magasins. Il en faut au moins un pour calculer les prix : retirer le dernier est refusé (null).
// Si le magasin de la liste est retiré, la liste passe au magasin restant.
export function withStore(settings: Settings, store: StoreId, on: boolean): Settings | null {
  const stores = on ? [...new Set([...settings.stores, store])] : settings.stores.filter((s) => s !== store);
  if (!stores.length) return null;
  return { ...settings, stores, currentStore: stores.includes(settings.currentStore) ? settings.currentStore : stores[0] };
}
