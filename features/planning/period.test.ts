import { describe, expect, it } from '@jest/globals';
import { assignMeal, emptyWeek, plannedMeals } from './week';
import { convertBudget, mealsInMonth, monthKey, monthName, monthWeeks, weeklyShare } from './period';

describe('période au mois', () => {
  it('liste les semaines qui touchent le mois', () => {
    // Décembre 2026 : du mardi 1er au jeudi 31 → 5 semaines, du lundi 30 novembre au lundi 28 décembre.
    expect(monthWeeks(new Date(2026, 11, 11))).toEqual(['2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21', '2026-12-28']);
    // Février 2027 commence un lundi et finit un dimanche : exactement 4 semaines.
    expect(monthWeeks(new Date(2027, 1, 10))).toEqual(['2027-02-01', '2027-02-08', '2027-02-15', '2027-02-22']);
    // Mars 2027 : du lundi 1er au mercredi 31 → 5 semaines.
    expect(monthWeeks(new Date(2027, 2, 31))).toHaveLength(5);
  });

  it('donne à la liste du mois une clé qui n’est jamais celle d’une semaine', () => {
    expect(monthKey(new Date(2026, 11, 20))).toBe('2026-12-01'); // le 1er est un mardi
    expect(monthKey(new Date(2027, 1, 10))).toBe('2027-02-02'); // le 1er est un lundi : on prend le 2
  });

  it('ne garde que les jours du mois dans une semaine à cheval', () => {
    // Semaine du lundi 30 novembre : lundi (30/11) hors du mois, mardi (1/12) dedans.
    const week = assignMeal(assignMeal(emptyWeek(), 0, 'midi', 'atassi'), 1, 'midi', 'chili');
    const later = assignMeal(emptyWeek(), 2, 'soir', 'curry');
    const month = mealsInMonth({ '2026-11-30': week, '2026-12-07': later }, new Date(2026, 11, 5));
    expect(plannedMeals(month).map((m) => m.recipeId)).toEqual(['chili', 'curry']);
  });

  it('convertit le budget en gardant le même rythme', () => {
    expect(convertBudget(40, 'week', 'month')).toBe(175);
    expect(convertBudget(175, 'month', 'week')).toBe(40);
    expect(convertBudget(40, 'week', 'week')).toBe(40);
    expect(weeklyShare(52, 'month')).toBeCloseTo(12, 6);
    expect(weeklyShare(40, 'week')).toBe(40);
  });

  it('nomme le mois', () => {
    expect(monthName(new Date(2026, 11, 1))).toBe('décembre');
  });
});
