import { describe, expect, it } from '@jest/globals';
import { DISCOVER_RECIPES, INGREDIENTS, RECIPES } from '../../data/demo';
import { NO_OVERRIDES } from '../prices/prices';
import { ingredientsCost, portionCost, recipeCost } from './cost';

const prices = { ingredients: INGREDIENTS, overrides: NO_OVERRIDES };
const recipe = (id: string) => RECIPES.find((r) => r.id === id)!;

describe('coût des recettes', () => {
  it('calcule le curry de pois chiches chez Aldi comme le prototype', () => {
    const curry = recipe('curry');
    // 800/400 × 0,59 + 400/400 × 1,29 + 300/1000 × 1,99 + 200/400 × 1,79 + 1/1 × 0,30 + 30/190 × 2,49
    expect(recipeCost(curry, prices, 'aldi')).toBeCloseTo(4.655, 3);
    expect(recipeCost(curry, prices, 'aldi').toFixed(2)).toBe('4.66');
    expect(portionCost(curry, prices, 'aldi').toFixed(2)).toBe('1.16');
  });

  it('divise par le nombre de portions de la recette', () => {
    const pesto = recipe('pesto');
    expect(portionCost(pesto, prices, 'aldi')).toBeCloseTo(recipeCost(pesto, prices, 'aldi') / 2, 10);
  });

  it('utilise les prix du magasin demandé', () => {
    const curry = recipe('curry');
    expect(recipeCost(curry, prices, 'auchan')).toBeGreaterThan(recipeCost(curry, prices, 'aldi'));
  });

  it('suit un prix corrigé', () => {
    const corrected = { ingredients: INGREDIENTS, overrides: { kept: { 'aldi:poischiche': 0.65 }, list: {} } };
    expect(recipeCost(recipe('curry'), corrected, 'aldi')).toBeCloseTo(4.655 + 2 * 0.06, 3);
  });

  it('a un prix Aldi et Auchan pour chaque ingrédient des recettes et des idées de Découvrir', () => {
    for (const r of [...RECIPES, ...DISCOVER_RECIPES]) {
      expect(Number.isFinite(recipeCost(r, prices, 'aldi'))).toBe(true);
      expect(Number.isFinite(recipeCost(r, prices, 'auchan'))).toBe(true);
    }
  });

  it('donne le coût par portion des idées de Découvrir comme le prototype', () => {
    const dal = DISCOVER_RECIPES.find((r) => r.id === 'dal')!;
    expect(portionCost(dal, prices, 'aldi').toFixed(2)).toBe('0.81');
  });

  it('calcule le coût d’un brouillon de recette (création)', () => {
    expect(ingredientsCost([], prices, 'aldi')).toBe(0);
    expect(ingredientsCost([{ id: 'riz', qty: 500 }], prices, 'aldi')).toBeCloseTo(0.995, 3);
  });
});
