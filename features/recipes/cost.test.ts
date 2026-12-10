import { describe, expect, it } from '@jest/globals';
import { DISCOVER_RECIPES, INGREDIENTS, RECIPES } from '../../data/demo';
import { NO_OVERRIDES } from '../prices/prices';
import { ingredientsCost, portionCost, recipeCost } from './cost';

const prices = { ingredients: INGREDIENTS, overrides: NO_OVERRIDES };
const recipe = (id: string) => RECIPES.find((r) => r.id === id)!;

describe('coût des recettes', () => {
  it('calcule le curry de pois chiches chez Aldi', () => {
    const curry = recipe('curry');
    // Pois chiches 800/400 × 0,59 + coco 1 × 1,29 + tomates 1 × 0,65 + épinards 200/400 × 1,79 + oignon 0,30
    // + ail 2/10 × 0,59 + pâte de curry 30/190 × 2,49 + huile 15/1000 × 1,79 + riz 300/1000 × 1,99
    expect(recipeCost(curry, prices, 'aldi')).toBeCloseTo(5.45, 3);
    expect(portionCost(curry, prices, 'aldi').toFixed(2)).toBe('1.36');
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
    expect(recipeCost(recipe('curry'), corrected, 'aldi')).toBeCloseTo(5.45 + 2 * 0.06, 3);
  });

  it('prend le prix de l’épicerie africaine pour ce que le magasin ne vend pas', () => {
    // Atassi chez Aldi : niébé, huile rouge et piment viennent de l'épicerie, le riz d'Aldi.
    const atassi = recipe('atassi');
    const expected = (300 / 1000) * 3.5 + (300 / 1000) * 1.99 + 0.65 + 0.3 + (40 / 500) * 3.5 + (1 / 10) * 1.5 + (1 / 12) * 0.79;
    expect(recipeCost(atassi, prices, 'aldi')).toBeCloseTo(expected, 6);
  });

  it('a un prix pour chaque ingrédient des recettes et des idées de Découvrir', () => {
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
