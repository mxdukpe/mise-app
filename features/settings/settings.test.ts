import { describe, expect, it } from '@jest/globals';
import { DEFAULT_ANSWERS, KeyValueStore, clampBudget, cleanPreference, loadSettings, saveAnswers, saveSettings, skipOnboarding, stepBudget, stepPortions, toggleSlot, withStore } from './settings';

const memoryStore = (): KeyValueStore => {
  const data = new Map<string, string>();
  return {
    getItem: async (key) => data.get(key) ?? null,
    setItem: async (key, value) => {
      data.set(key, value);
    },
  };
};

describe('réponses de l’onboarding', () => {
  it('ne trouve rien tant que l’onboarding n’est pas terminé', async () => {
    expect(await loadSettings(memoryStore())).toBeNull();
  });

  it('enregistre les réponses et les relit telles quelles', async () => {
    const store = memoryStore();
    await saveAnswers(store, { weeklyBudget: 55, slots: ['soir'], preferences: ['Halal', 'Sans gluten'], stores: ['auchan'], nearbyStores: false });
    expect(await loadSettings(store)).toEqual({
      weeklyBudget: 55,
      slots: ['soir'],
      preferences: ['Halal', 'Sans gluten'],
      stores: ['auchan'],
      nearbyStores: false,
      currentStore: 'auchan',
      onboardingDone: true,
      homeStore: null,
      themeMode: 'system',
      portions: 2,
      notifications: { sunday: true, cooking: false },
    });
  });

  it('garde Aldi comme magasin courant quand il est choisi', async () => {
    const settings = await saveAnswers(memoryStore(), { ...DEFAULT_ANSWERS, stores: ['auchan', 'aldi'] });
    expect(settings.currentStore).toBe('aldi');
  });

  it('« Passer » enregistre les valeurs par défaut', async () => {
    const store = memoryStore();
    await skipOnboarding(store);
    expect(await loadSettings(store)).toEqual({
      weeklyBudget: 40,
      period: 'week',
      slots: ['matin', 'midi', 'gouter', 'soir'],
      preferences: [],
      stores: ['aldi', 'auchan'],
      nearbyStores: true,
      currentStore: 'aldi',
      onboardingDone: true,
      homeStore: null,
      themeMode: 'system',
      portions: 2,
      notifications: { sunday: true, cooking: false },
    });
  });

  it('change le budget par pas de 5 €, entre 5 et 2999 € (un budget au mois peut être grand)', () => {
    expect(stepBudget(40, 1)).toBe(45);
    expect(stepBudget(40, -1)).toBe(35);
    expect(stepBudget(5, -1)).toBe(5);
    expect(stepBudget(2999, 1)).toBe(2999);
  });

  it('garde le magasin choisi dans Courses', async () => {
    const store = memoryStore();
    const settings = await saveAnswers(store, DEFAULT_ANSWERS);
    await saveSettings(store, { ...settings, currentStore: 'auchan' });
    expect((await loadSettings(store))?.currentStore).toBe('auchan');
  });

  it('relit d’anciens réglages avec les valeurs par défaut des nouveaux champs', async () => {
    const store = memoryStore();
    await store.setItem('settings', JSON.stringify({ ...DEFAULT_ANSWERS, currentStore: 'aldi', onboardingDone: true }));
    const settings = await loadSettings(store);
    expect(settings?.themeMode).toBe('system');
    expect(settings?.notifications).toEqual({ sunday: true, cooking: false });
  });
});

describe('réglages', () => {
  it('change les portions de 1 en 1, entre 1 et 8', () => {
    expect(stepPortions(2, 1)).toBe(3);
    expect(stepPortions(1, -1)).toBe(1);
    expect(stepPortions(8, 1)).toBe(8);
  });

  it('coche et décoche les repas, dans l’ordre de la journée, sans jamais tout retirer', () => {
    expect(toggleSlot(['soir'], 'matin')).toEqual(['matin', 'soir']);
    expect(toggleSlot(['matin', 'midi', 'gouter', 'soir'], 'gouter')).toEqual(['matin', 'midi', 'soir']);
    expect(toggleSlot(['midi'], 'midi')).toEqual(['midi']);
  });

  it('garde un budget tapé au clavier entre 5 et 2999 €', () => {
    expect(clampBudget(37)).toBe(37);
    expect(clampBudget(0)).toBe(5);
    expect(clampBudget(5000)).toBe(2999);
  });

  it('nettoie une préférence écrite à la main et refuse les doublons', () => {
    expect(cleanPreference('  épicé  ', [])).toBe('Épicé');
    expect(cleanPreference('vegetarien', ['Végétarien'])).toBeNull();
    expect(cleanPreference('   ', [])).toBeNull();
  });

  it('garde au moins un magasin et suit le magasin restant', async () => {
    const settings = await saveAnswers(memoryStore(), DEFAULT_ANSWERS);
    const withoutAldi = withStore(settings, 'aldi', false)!;
    expect(withoutAldi.stores).toEqual(['auchan']);
    expect(withoutAldi.currentStore).toBe('auchan');
    expect(withStore(withoutAldi, 'auchan', false)).toBeNull();
    expect(withStore(withoutAldi, 'aldi', true)!.stores).toEqual(['auchan', 'aldi']);
  });
});
