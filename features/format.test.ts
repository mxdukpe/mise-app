import { describe, expect, it } from '@jest/globals';
import { INGREDIENTS } from '../data/demo';
import { distance, draftQty, euro, euroSpoken, listQty, parseNumber, recipeQty, walkMinutes } from './format';

describe('formats', () => {
  it('écrit les prix à la française, avec une espace insécable', () => {
    expect(euro(12.4)).toBe('12,40 €');
    expect(euro(0.5)).toBe('0,50 €');
  });

  it('écrit les prix pour VoiceOver', () => {
    expect(euroSpoken(1.35)).toBe('1 euro 35');
    expect(euroSpoken(12)).toBe('12 euros');
    expect(euroSpoken(27.88)).toBe('27 euros 88');
    expect(euroSpoken(0.29)).toBe('0 euro 29');
    // Moins de 10 centimes : le zéro se lit, sinon 2,08 € s'entend comme 2,80 €.
    expect(euroSpoken(2.08)).toBe('2 euros 08');
    expect(euroSpoken(1.06)).toBe('1 euro 06');
  });

  it('lit un nombre saisi avec une virgule, un point ou un « € »', () => {
    expect(parseNumber('1,89')).toBe(1.89);
    expect(parseNumber(' 1.89 € ')).toBe(1.89);
    expect(parseNumber('abc')).toBeNull();
  });

  it('écrit les quantités de la liste comme le prototype', () => {
    expect(listQty(INGREDIENTS.poischiche, 2)).toBe('2 × 400 g');
    expect(listQty(INGREDIENTS.riz, 1)).toBe('1 kg');
    expect(listQty(INGREDIENTS.oeuf, 1)).toBe('6');
    expect(listQty(INGREDIENTS.oignon, 4)).toBe('4 pièces');
    expect(listQty(INGREDIENTS.coco, 1)).toBe('400 ml');
  });

  it('écrit les quantités d’une recette comme le prototype', () => {
    expect(recipeQty(INGREDIENTS.poischiche, 800)).toBe('2 boîtes');
    expect(recipeQty(INGREDIENTS.curry, 30)).toBe('2 c. à s.');
    expect(recipeQty(INGREDIENTS.coco, 400)).toBe('40 cl');
    expect(recipeQty(INGREDIENTS.oignon, 1)).toBe('1 pièce');
    expect(recipeQty(INGREDIENTS.riz, 300)).toBe('300 g');
    expect(draftQty(INGREDIENTS.pates, 1000)).toBe('2 × 500 g');
    expect(draftQty(INGREDIENTS.pates, 200)).toBe('200 g');
  });

  it('écrit les distances et le temps à pied comme le prototype', () => {
    expect(distance(650)).toBe('650 m');
    expect(distance(1200)).toBe('1,2 km');
    expect(distance(2100)).toBe('2,1 km');
    expect(walkMinutes(650)).toBe(8);
    expect(walkMinutes(1200)).toBe(15);
  });
});
