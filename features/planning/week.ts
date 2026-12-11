// Semaine de repas : 7 jours (lundi = 0) × 4 repas (petit-déj, midi, goûter, dîner), et dates de la semaine en cours.
// Chacun choisit dans les réglages les repas qu'il planifie ; les autres créneaux restent vides et cachés.

import { Recipe, Slot, WeekSummary } from '../../data/model';

export const DAYS = [
  { short: 'LUN', long: 'Lundi', lower: 'lundi' },
  { short: 'MAR', long: 'Mardi', lower: 'mardi' },
  { short: 'MER', long: 'Mercredi', lower: 'mercredi' },
  { short: 'JEU', long: 'Jeudi', lower: 'jeudi' },
  { short: 'VEN', long: 'Vendredi', lower: 'vendredi' },
  { short: 'SAM', long: 'Samedi', lower: 'samedi' },
  { short: 'DIM', long: 'Dimanche', lower: 'dimanche' },
] as const;

export const SLOTS: Slot[] = ['matin', 'midi', 'gouter', 'soir'];

export const SLOT_LABELS: Record<Slot, string> = { matin: 'Petit-déj', midi: 'Midi', gouter: 'Goûter', soir: 'Dîner' };
// Pastel de chaque repas dans le carnet (clés de la palette de theme.ts).
export const SLOT_TINT = { matin: 'peche', midi: 'matcha', gouter: 'bonbon', soir: 'alu' } as const satisfies Record<Slot, string>;

// Dans une phrase : « jeudi au petit-déj », « jeudi au dîner ».
export const SLOT_IN_SENTENCE: Record<Slot, string> = { matin: 'au petit-déj', midi: 'à midi', gouter: 'au goûter', soir: 'au dîner' };

// Repas choisis, toujours dans l'ordre de la journée.
export const orderSlots = (slots: readonly Slot[]) => SLOTS.filter((s) => slots.includes(s));

export type MealSlotData = {
  day: number; // 0 = lundi
  slot: Slot;
  recipeId: string | null;
  prepared: boolean;
};

export type WeekPlan = { meals: MealSlotData[] };

type FindRecipe = (id: string) => Recipe | undefined;

// Semaine vide : 28 créneaux (7 jours × 4 repas), tous sans recette.
export function emptyWeek(): WeekPlan {
  return { meals: DAYS.flatMap((_, day) => SLOTS.map((slot) => ({ day, slot, recipeId: null, prepared: false }))) };
}

// Semaine d'exemple de « Planifier pour moi », limitée aux créneaux choisis dans les réglages.
export function sampleWeek(sample: { day: number; slot: Slot; recipeId: string; prepared?: boolean }[], slots: Slot[]): WeekPlan {
  let plan = emptyWeek();
  for (const s of sample) {
    if (!slots.includes(s.slot)) continue;
    plan = assignMeal(plan, s.day, s.slot, s.recipeId);
    if (s.prepared) plan = togglePrepared(plan, s.day, s.slot);
  }
  return plan;
}

export const findMeal = (plan: WeekPlan, day: number, slot: Slot) => plan.meals.find((m) => m.day === day && m.slot === slot);

const update = (plan: WeekPlan, day: number, slot: Slot, change: (m: MealSlotData) => MealSlotData): WeekPlan => ({
  meals: plan.meals.map((m) => (m.day === day && m.slot === slot ? change(m) : m)),
});

// Choisir ou remplacer la recette d'un créneau : le repas repart « non préparé ».
export const assignMeal = (plan: WeekPlan, day: number, slot: Slot, recipeId: string) =>
  update(plan, day, slot, (m) => ({ ...m, recipeId, prepared: false }));

// Retirer un repas du planning ; `removed` sert à l'annuler depuis la snackbar.
export function removeMeal(plan: WeekPlan, day: number, slot: Slot) {
  const removed = findMeal(plan, day, slot);
  return { plan: update(plan, day, slot, (m) => ({ ...m, recipeId: null, prepared: false })), removed };
}

// « Annuler » après un retrait : le créneau retrouve sa recette et son état préparé.
export const restoreMeal = (plan: WeekPlan, meal: MealSlotData) => update(plan, meal.day, meal.slot, () => ({ ...meal }));

export const togglePrepared = (plan: WeekPlan, day: number, slot: Slot) =>
  update(plan, day, slot, (m) => (m.recipeId ? { ...m, prepared: !m.prepared } : m));

// Repas planifiés dans l'ordre de la semaine : lundi petit-déj, lundi midi… mardi petit-déj…
export const plannedMeals = (plan: WeekPlan) =>
  plan.meals.filter((m) => m.recipeId).sort((a, b) => a.day - b.day || SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot));

export const preparedCount = (plan: WeekPlan) => plan.meals.filter((m) => m.recipeId && m.prepared).length;

export const mealsOfDay = (plan: WeekPlan, day: number, slots: Slot[]) =>
  slots.filter((slot) => findMeal(plan, day, slot)?.recipeId).length;

// « (reste) » : une recette batch déjà prévue plus tôt dans la semaine. Comme dans le prototype, le reste se réchauffe en 5 min.
export function isLeftover(plan: WeekPlan, day: number, slot: Slot, findRecipe: FindRecipe) {
  const meal = findMeal(plan, day, slot);
  if (!meal?.recipeId || !findRecipe(meal.recipeId)?.tags.includes('batch')) return false;
  const order = plannedMeals(plan);
  const at = order.findIndex((m) => m.day === day && m.slot === slot);
  return order.slice(0, at).some((m) => m.recipeId === meal.recipeId);
}

export const LEFTOVER_MINUTES = 5;

// Un jour compte dans la série s'il a au moins un repas préparé.
const preparedDays = (plan: WeekPlan) => DAYS.map((_, day) => plan.meals.some((m) => m.day === day && m.recipeId && m.prepared));

// Série en cours : jours d'affilée avec un repas préparé, jusqu'à aujourd'hui. Aujourd'hui sans repas préparé
// ne casse pas encore la série (la journée n'est pas finie) : on compte alors jusqu'à hier.
export function currentStreak(plan: WeekPlan, today: number) {
  const days = preparedDays(plan);
  let end = days[today] ? today : today - 1;
  let streak = 0;
  while (end >= 0 && days[end]) {
    streak++;
    end--;
  }
  return streak;
}

// Série d'une semaine terminée : la plus longue suite de jours avec un repas préparé.
export function bestStreak(plan: WeekPlan) {
  let best = 0;
  let run = 0;
  for (const ok of preparedDays(plan)) {
    run = ok ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

// Coût de la semaine : les portions des réglages pour chaque créneau planifié.
export function weekCost(plan: WeekPlan, findRecipe: FindRecipe, portionCost: (r: Recipe) => number, portions = 1) {
  return plannedMeals(plan).reduce((total, m) => {
    const recipe = findRecipe(m.recipeId!);
    return recipe ? total + portionCost(recipe) * portions : total;
  }, 0);
}

// Bilan d'une semaine qui vient de se terminer, enregistré dans l'historique.
export function summarizeWeek(weekStart: string, plan: WeekPlan, spent: number, budget: number): WeekSummary {
  return {
    weekStart,
    planned: plannedMeals(plan).length,
    prepared: preparedCount(plan),
    spent: Math.round(spent * 100) / 100,
    budget,
    streak: bestStreak(plan),
    demo: false,
  };
}

/* ---------- Dates ---------- */

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

// Index du jour dans la semaine (lundi = 0).
export const dayIndex = (date: Date) => (date.getDay() + 6) % 7;

export function startOfWeek(date: Date): Date {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  monday.setDate(monday.getDate() - dayIndex(date));
  return monday;
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

// Clé d'une semaine en base : la date locale de son lundi, « 2026-10-26 ».
export function weekKey(date: Date) {
  const m = startOfWeek(date);
  return `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}-${String(m.getDate()).padStart(2, '0')}`;
}

export function fromWeekKey(key: string) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

// « 26 oct. »
export const shortDate = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]}`;

// « 26 oct. – 1 nov. »
export const weekRange = (monday: Date) => `${shortDate(monday)} – ${shortDate(addDays(monday, 6))}`;

// « Jeudi 29 », « Dimanche 1er »
export const dayTitle = (monday: Date, index: number) => {
  const n = addDays(monday, index).getDate();
  return `${DAYS[index].long} ${n === 1 ? '1er' : n}`;
};

// Numéro du jour dans le bandeau : « 29 », « 1 »
export const dayNumber = (monday: Date, index: number) => addDays(monday, index).getDate();
