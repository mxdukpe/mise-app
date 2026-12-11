// Période de courses : à la semaine (par défaut) ou au mois, pour ceux qui font un gros plein par mois.
// Au mois, le budget est celui du mois, on planifie les semaines du mois à l'avance, et la liste de courses
// rassemble tous les repas prévus dans le mois (jour par jour : une semaine à cheval sur deux mois est partagée).

import { MealSlotData, WeekPlan, addDays, fromWeekKey, weekKey } from './week';

export type Period = 'week' | 'month';

export const PERIOD_LABELS: Record<Period, string> = { week: 'Par semaine', month: 'Par mois' };
export const PER_PERIOD: Record<Period, string> = { week: 'par semaine', month: 'par mois' };
export const BUDGET_PRESETS: Record<Period, readonly number[]> = { week: [30, 40, 50, 60], month: [120, 160, 200, 250] };

const WEEKS_PER_MONTH = 52 / 12;

const MONTH_NAMES = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

// « décembre »
export const monthName = (date: Date) => MONTH_NAMES[date.getMonth()];

const firstOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);
const lastOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth() + 1, 0);
const sameMonth = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();

// Semaines (clés des lundis) qui ont au moins un jour dans le mois de `date` : 4 à 6.
export function monthWeeks(date: Date): string[] {
  const weeks: string[] = [];
  for (let d = firstOfMonth(date); d <= lastOfMonth(date); d = addDays(d, 7)) weeks.push(weekKey(d));
  const last = weekKey(lastOfMonth(date));
  if (!weeks.includes(last)) weeks.push(last);
  return weeks;
}

// Clé de la liste du mois, pour les cases cochées et les prix corrigés « pour cette liste » : le 1er du mois, ou le 2
// quand le 1er est un lundi. Les clés des semaines étant toujours des lundis, les deux listes ne se mélangent jamais.
export function monthKey(date: Date): string {
  const first = firstOfMonth(date);
  return weekKey(first) === toKey(first) ? toKey(addDays(first, 1)) : toKey(first);
}

const toKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Repas des semaines données qui tombent dans le mois de `date`, réunis en un seul planning (pour le coût et la liste).
export function mealsInMonth(plans: Record<string, WeekPlan>, date: Date): WeekPlan {
  const meals: MealSlotData[] = [];
  for (const [week, plan] of Object.entries(plans)) {
    const monday = fromWeekKey(week);
    for (const m of plan.meals) if (m.recipeId && sameMonth(addDays(monday, m.day), date)) meals.push(m);
  }
  return { meals };
}

// Budget d'une semaine, quelle que soit la période choisie (pour le Bilan, qui reste à la semaine).
export const weeklyShare = (budget: number, period: Period) => (period === 'month' ? budget / WEEKS_PER_MONTH : budget);

// Changer de période garde le même rythme de dépense : 40 € par semaine → 175 € par mois, arrondi à 5 €.
export function convertBudget(budget: number, from: Period, to: Period): number {
  if (from === to) return budget;
  const n = to === 'month' ? budget * WEEKS_PER_MONTH : budget / WEEKS_PER_MONTH;
  return Math.max(5, Math.round(n / 5) * 5);
}
