import { describe, expect, it } from '@jest/globals';
import { RECIPES } from '../../data/demo';
import { suggestTarget } from './addToPlan';
import { assignMeal, emptyWeek } from './week';

describe('ajouter au planning', () => {
  it('propose le prochain créneau libre à partir d’aujourd’hui, dans l’ordre de la journée', () => {
    let plan = assignMeal(emptyWeek(), 3, 'matin', 'porridge');
    expect(suggestTarget(plan, ['matin', 'midi', 'soir'], 3)).toEqual({ day: 3, slot: 'midi' });
    plan = assignMeal(assignMeal(plan, 3, 'midi', 'curry'), 3, 'soir', 'atassi');
    expect(suggestTarget(plan, ['matin', 'midi', 'soir'], 3)).toEqual({ day: 4, slot: 'matin' });
  });

  it('propose un repas qui convient à la recette : un plat à midi, un porridge au petit-déj', () => {
    const atassi = RECIPES.find((r) => r.id === 'atassi')!;
    const porridge = RECIPES.find((r) => r.id === 'porridge')!;
    expect(suggestTarget(emptyWeek(), ['matin', 'midi', 'soir'], 2, atassi)).toEqual({ day: 2, slot: 'midi' });
    expect(suggestTarget(emptyWeek(), ['matin', 'midi', 'soir'], 2, porridge)).toEqual({ day: 2, slot: 'matin' });
  });

  it('semaine pleine : aujourd’hui au premier repas, qui sera remplacé', () => {
    let plan = emptyWeek();
    for (let d = 5; d < 7; d++) plan = assignMeal(plan, d, 'soir', 'riz');
    expect(suggestTarget(plan, ['soir'], 5)).toEqual({ day: 5, slot: 'soir' });
  });
});
