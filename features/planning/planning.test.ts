import { describe, expect, it } from '@jest/globals';
import { DISCOVER_RECIPES, INGREDIENTS, RECIPES, SAMPLE_WEEK } from '../../data/demo';
import { Slot, StoreId } from '../../data/model';
import { NO_OVERRIDES, PriceOverrides, withLinePrice } from '../prices/prices';
import { portionCost } from '../recipes/cost';
import { compareStores, remainingCount, shoppingList } from './shopping';
import {
  WeekPlan,
  assignMeal,
  bestStreak,
  currentStreak,
  dayIndex,
  dayTitle,
  emptyWeek,
  findMeal,
  fromWeekKey,
  isLeftover,
  plannedMeals,
  preparedCount,
  removeMeal,
  restoreMeal,
  sampleWeek,
  startOfWeek,
  summarizeWeek,
  togglePrepared,
  weekCost,
  weekKey,
  weekRange,
} from './week';

const find = (id: string) => RECIPES.find((r) => r.id === id) ?? DISCOVER_RECIPES.find((r) => r.id === id);
const prices = (overrides: PriceOverrides = NO_OVERRIDES) => ({ ingredients: INGREDIENTS, overrides });
const cost = (plan: WeekPlan, store: StoreId) => weekCost(plan, find, (r) => portionCost(r, prices(), store));
const sample = (slots: Slot[] = ['midi', 'soir']) => sampleWeek(SAMPLE_WEEK, slots);

// Valeurs de référence de la semaine d'exemple (11 repas), recalculées avec les vraies recettes de la phase 2.
describe('semaine d’exemple', () => {
  it('reprend les 11 repas du prototype, limités aux créneaux choisis', () => {
    expect(plannedMeals(sample())).toHaveLength(11);
    expect(plannedMeals(sample(['midi']))).toHaveLength(6);
    expect(preparedCount(sample())).toBe(1);
  });

  it('coûte une portion par créneau', () => {
    expect(cost(sample(), 'aldi').toFixed(2)).toBe('13.78');
    expect(cost(sample(), 'auchan').toFixed(2)).toBe('15.23');
    expect(cost(emptyWeek(), 'aldi')).toBe(0);
  });
});

describe('modifier le planning', () => {
  it('remplace une recette et repart d’un repas non préparé', () => {
    const plan = assignMeal(sample(), 0, 'midi', 'omelette');
    expect(findMeal(plan, 0, 'midi')).toEqual({ day: 0, slot: 'midi', recipeId: 'omelette', prepared: false });
  });

  it('retire un repas, puis l’annule à l’identique', () => {
    const { plan, removed } = removeMeal(sample(), 0, 'midi');
    expect(findMeal(plan, 0, 'midi')?.recipeId).toBeNull();
    expect(plannedMeals(plan)).toHaveLength(10);
    expect(removed).toEqual({ day: 0, slot: 'midi', recipeId: 'curry', prepared: true });
    expect(restoreMeal(plan, removed!)).toEqual(sample());
  });

  it('coche et décoche un repas préparé, jamais un créneau vide', () => {
    expect(findMeal(togglePrepared(sample(), 0, 'soir'), 0, 'soir')?.prepared).toBe(true);
    expect(findMeal(togglePrepared(emptyWeek(), 0, 'soir'), 0, 'soir')?.prepared).toBe(false);
  });
});

describe('« (reste) »', () => {
  it('marque une recette batch qui revient dans la semaine', () => {
    const plan = sample();
    expect(isLeftover(plan, 0, 'midi', find)).toBe(false); // curry, premier
    expect(isLeftover(plan, 1, 'midi', find)).toBe(true); // curry, revient mardi
    expect(isLeftover(plan, 3, 'midi', find)).toBe(true); // soupe
    expect(isLeftover(plan, 6, 'soir', find)).toBe(true); // riz sauté, batch
  });

  it('ignore une recette qui n’est pas batch', () => {
    const plan = assignMeal(assignMeal(emptyWeek(), 0, 'midi', 'pesto'), 1, 'midi', 'pesto');
    expect(isLeftover(plan, 1, 'midi', find)).toBe(false);
  });

  it('suit l’ordre de la semaine, le midi avant le soir', () => {
    const plan = assignMeal(assignMeal(emptyWeek(), 2, 'soir', 'chili'), 2, 'midi', 'chili');
    expect(isLeftover(plan, 2, 'midi', find)).toBe(false);
    expect(isLeftover(plan, 2, 'soir', find)).toBe(true);
  });
});

describe('séries', () => {
  const prepared = (days: number[]) => days.reduce((p, d) => togglePrepared(assignMeal(p, d, 'midi', 'pesto'), d, 'midi'), emptyWeek());

  it('compte les jours d’affilée jusqu’à aujourd’hui', () => {
    expect(currentStreak(prepared([0, 1, 2]), 2)).toBe(3);
    expect(currentStreak(prepared([0, 2, 3]), 3)).toBe(2);
    expect(currentStreak(emptyWeek(), 4)).toBe(0);
  });

  it('ne casse pas la série tant que la journée n’est pas finie', () => {
    expect(currentStreak(prepared([0, 1, 2]), 3)).toBe(3);
  });

  it('garde la plus longue série d’une semaine terminée', () => {
    expect(bestStreak(prepared([0, 1, 3, 4, 5]))).toBe(3);
  });
});

describe('liste de courses', () => {
  const week = sample();

  it('donne le total chez Aldi et chez Auchan', () => {
    const aldi = shoppingList(week, find, prices(), 'aldi');
    expect(aldi.items).toHaveLength(28);
    expect(aldi.total.toFixed(2)).toBe('36.20');
    expect(shoppingList(week, find, prices(), 'auchan').total.toFixed(2)).toBe('40.09');
  });

  it('compare les magasins', () => {
    const totals = compareStores(week, find, prices(), ['aldi', 'auchan']).map((t) => [t.store, t.total.toFixed(2)]);
    expect(totals).toEqual([
      ['aldi', '36.20'],
      ['auchan', '40.09'],
    ]);
  });

  it('range les rayons dans l’ordre de chaque magasin, les articles par nom', () => {
    expect(shoppingList(week, find, prices(), 'aldi').groups.map((g) => g.aisle)).toEqual(['epicerie', 'frais', 'fruits', 'boulangerie']);
    expect(shoppingList(week, find, prices(), 'auchan').groups.map((g) => g.aisle)).toEqual(['fruits', 'frais', 'epicerie', 'boulangerie']);
    const frais = shoppingList(week, find, prices(), 'aldi').groups[1].items.map((i) => i.name);
    expect(frais).toEqual([...frais].sort((a, b) => a.localeCompare(b, 'fr')));
  });

  it('additionne un ingrédient partagé puis arrondit au conditionnement', () => {
    const items = shoppingList(week, find, prices(), 'aldi').items;
    const oignon = items.find((i) => i.ingredientId === 'oignon')!;
    expect(oignon.packs).toBe(4);
    expect(oignon.qty).toBe('4 pièces');
    expect(items.find((i) => i.ingredientId === 'riz')!.qty).toBe('1 kg');
  });

  it('applique un prix corrigé et dit s’il est gardé ou pour cette liste', () => {
    // Œufs : 1 boîte de 6 dans la liste, vue à 2,19 € en rayon.
    const kept = withLinePrice(NO_OVERRIDES, 'oeuf', 'aldi', 2.19, 1, 'kept');
    const list = shoppingList(week, find, prices(kept), 'aldi');
    const oeuf = list.items.find((i) => i.ingredientId === 'oeuf')!;
    expect(oeuf.price).toBeCloseTo(2.19, 10);
    expect(oeuf.edited).toBe('kept');
    expect(list.total.toFixed(2)).toBe('36.50');
    const once = withLinePrice(NO_OVERRIDES, 'oeuf', 'aldi', 2.19, 1, 'list');
    expect(shoppingList(week, find, prices(once), 'aldi').items.find((i) => i.ingredientId === 'oeuf')!.edited).toBe('list');
  });

  it('compte les articles qui restent à mettre dans le panier', () => {
    const list = shoppingList(week, find, prices(), 'aldi');
    expect(remainingCount(list, {})).toBe(28);
    expect(remainingCount(list, { oeuf: true, riz: true, sel: true })).toBe(26);
  });

  it('met à part ce qui s’achète à l’épicerie africaine, en dernier', () => {
    const plan = assignMeal(assignMeal(emptyWeek(), 0, 'midi', 'atassi'), 0, 'soir', 'aloko');
    const aldi = shoppingList(plan, find, prices(), 'aldi');
    const afrique = aldi.groups[aldi.groups.length - 1];
    expect(afrique.aisle).toBe('afrique');
    expect(afrique.label).toBe('Épicerie africaine');
    // Le plantain n'est pas chez Aldi : épicerie. Chez Auchan, il reste dans le rayon du magasin.
    expect(afrique.items.map((i) => i.ingredientId).sort()).toEqual(['huilerouge', 'niebe', 'piment', 'plantain']);
    expect(aldi.items.find((i) => i.ingredientId === 'riz')!.shop).toBe('aldi');
    const auchan = shoppingList(plan, find, prices(), 'auchan');
    expect(auchan.items.find((i) => i.ingredientId === 'plantain')!.shop).toBe('auchan');
    // Les prix de l'épicerie comptent dans le total des deux magasins.
    expect(aldi.total).toBeGreaterThan(aldi.groups.slice(0, -1).flatMap((g) => g.items).reduce((t, i) => t + i.price, 0));
  });

  it('est vide quand la semaine est vide', () => {
    const list = shoppingList(emptyWeek(), find, prices(), 'aldi');
    expect(list.groups).toEqual([]);
    expect(list.total).toBe(0);
  });

  it('suit les portions des réglages', () => {
    // Atassi : recette pour 4 avec 300 g de niébé (paquet de 1 kg). 3 repas pour 4 → 900 g, pour 6 → 1,35 kg.
    const plan = [0, 1, 2].reduce((p, day) => assignMeal(p, day, 'midi', 'atassi'), emptyWeek());
    const niebe = (portions: number) => shoppingList(plan, find, prices(), 'aldi', portions).items.find((i) => i.ingredientId === 'niebe')!.packs;
    expect(niebe(4)).toBe(1);
    expect(niebe(6)).toBe(2);
  });
});

describe('coût de la semaine et portions', () => {
  it('compte les portions des réglages pour chaque repas', () => {
    const plan = assignMeal(assignMeal(emptyWeek(), 0, 'midi', 'atassi'), 1, 'soir', 'chili');
    const one = cost(plan, 'aldi');
    const two = weekCost(plan, find, (r) => portionCost(r, prices(), 'aldi'), 2);
    expect(two).toBeCloseTo(one * 2, 6);
  });
});

describe('semaine en cours', () => {
  const jeudi = new Date(2026, 9, 29); // jeudi 29 octobre 2026

  it('part du lundi de la semaine en cours', () => {
    expect(dayIndex(jeudi)).toBe(3);
    expect(startOfWeek(jeudi).getDate()).toBe(26);
    expect(dayIndex(new Date(2026, 10, 1))).toBe(6); // dimanche
  });

  it('identifie la semaine par la date de son lundi, même en changeant de mois', () => {
    expect(weekKey(jeudi)).toBe('2026-10-26');
    expect(weekKey(new Date(2026, 10, 1))).toBe('2026-10-26');
    expect(weekKey(new Date(2026, 10, 2))).toBe('2026-11-02');
    expect(fromWeekKey('2026-10-26').getTime()).toBe(new Date(2026, 9, 26).getTime());
  });

  it('affiche les dates comme les maquettes', () => {
    const monday = startOfWeek(jeudi);
    expect(weekRange(monday)).toBe('26 oct. – 1 nov.');
    expect(dayTitle(monday, 3)).toBe('Jeudi 29');
    expect(dayTitle(monday, 6)).toBe('Dimanche 1er');
  });

  it('résume une semaine terminée pour le bilan', () => {
    expect(summarizeWeek('2026-10-26', sample(), 12.1234, 40)).toEqual({
      weekStart: '2026-10-26',
      planned: 11,
      prepared: 1,
      spent: 12.12,
      budget: 40,
      streak: 1,
      demo: false,
    });
  });
});
