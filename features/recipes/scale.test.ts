import { describe, expect, it } from '@jest/globals';
import { INGREDIENTS, RECIPES } from '../../data/demo';
import { recipeQty } from '../format';
import { scaleFactor, scaledIngredients } from './scale';

const atassi = RECIPES.find((r) => r.id === 'atassi')!; // pour 4
const qty = (portions: number, id: string) => {
  const item = scaledIngredients(atassi, portions).find((i) => i.id === id)!;
  return recipeQty(INGREDIENTS[id], item.qty);
};

describe('recette adaptée aux portions des réglages', () => {
  it('ne change rien quand les portions sont celles de la recette', () => {
    expect(scaleFactor(atassi, 4)).toBe(1);
    expect(scaledIngredients(atassi, 4)).toEqual(atassi.ingredients);
  });

  it('divise ou multiplie les quantités', () => {
    expect(qty(2, 'niebe')).toBe('150 g');
    expect(qty(8, 'niebe')).toBe('600 g');
  });

  it('arrondit proprement', () => {
    expect(qty(3, 'niebe')).toBe('225 g'); // 225 tout rond
    expect(qty(1, 'niebe')).toBe('75 g');
    expect(qty(5, 'riz')).toBe('375 g');
    expect(recipeQty({ ...INGREDIENTS.niebe }, 133.33)).toBe('135 g');
    expect(recipeQty({ ...INGREDIENTS.niebe }, 0.2)).toBe('1 g'); // jamais 0
  });

  it('garde des demi-pièces pour ce qui se compte', () => {
    expect(qty(2, 'oignon')).toBe('0,5 pièce');
    expect(qty(8, 'oignon')).toBe('2 pièces');
  });
});
