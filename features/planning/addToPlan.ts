import { Recipe, Slot } from '../../data/model';
import { fitsSlot } from '../settings/preferences';
import { DAYS, WeekPlan, findMeal } from './week';

// « Ajouter au planning » depuis une fiche recette : on propose le prochain créneau libre à partir d'aujourd'hui,
// parmi les repas choisis dans les réglages, en commençant par ceux qui conviennent à la recette (un porridge au
// petit-déj, un plat à midi ou au dîner) ; semaine pleine, aujourd'hui au premier de ces repas (qui sera remplacé).
export function suggestTarget(plan: WeekPlan, slots: readonly Slot[], today: number, recipe?: Recipe): { day: number; slot: Slot } {
  const start = Math.max(0, Math.min(today, DAYS.length - 1));
  const fitting = recipe ? slots.filter((s) => fitsSlot(recipe, s)) : [];
  const order = fitting.length ? fitting : [...slots];
  for (let day = start; day < DAYS.length; day++) {
    const free = order.find((slot) => !findMeal(plan, day, slot)?.recipeId);
    if (free) return { day, slot: free };
  }
  return { day: start, slot: order[0] ?? 'soir' };
}
