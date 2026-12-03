import { describe, expect, it } from '@jest/globals';
import { reminders } from './schedule';

const monday = new Date(2026, 10, 30); // lundi 30 novembre 2026
const tuesdayNoon = new Date(2026, 11, 1, 12, 0);

describe('reminders', () => {
  it('rien quand les deux rappels sont coupés', () => {
    expect(reminders({ sunday: false, cooking: false }, [], monday, tuesdayNoon)).toEqual([]);
  });

  it('rappel du dimanche à 18 h, chaque semaine', () => {
    const [r] = reminders({ sunday: true, cooking: false }, [], monday, tuesdayNoon);
    expect(r.trigger).toEqual({ kind: 'weekly', weekday: 1, hour: 18, minute: 0 });
  });

  it('avant de cuisiner : seulement les soirs à venir, pas encore préparés, à 19 h', () => {
    const meals = [
      { day: 0, slot: 'soir' as const, recipeName: 'Curry', prepared: false }, // lundi : passé
      { day: 1, slot: 'midi' as const, recipeName: 'Riz', prepared: false }, // midi : pas de rappel
      { day: 1, slot: 'soir' as const, recipeName: 'Pesto', prepared: false }, // mardi soir : oui
      { day: 2, slot: 'soir' as const, recipeName: 'Soupe', prepared: true }, // déjà préparé
      { day: 3, slot: 'soir' as const, recipeName: 'Chili', prepared: false }, // jeudi soir : oui
    ];
    const out = reminders({ sunday: false, cooking: true }, meals, monday, tuesdayNoon);
    expect(out.map((r) => r.title)).toEqual(['Dans 30 min : Pesto', 'Dans 30 min : Chili']);
    expect(out[0].trigger).toEqual({ kind: 'date', date: new Date(2026, 11, 1, 19, 0) });
  });
});
