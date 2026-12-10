import { Recipe, Slot } from '../../data/model';
import { Preference } from './settings';

// Préférences qui guident les propositions de Mise (« Planifier pour moi », « Choisir une recette »), par l'étiquette
// des recettes. « Végétarien » écarte les recettes sans l'étiquette « végé » ; « Riche en protéines » et « Plus léger »
// font passer d'abord les recettes qui l'ont, sans rien cacher. Pas de calories : la charte de Mise n'en affiche pas.
// Les autres préférences (sans porc, halal…) n'ont pas encore de données dans les recettes : elles sont gardées sans effet.
const BOOSTS: Partial<Record<Preference, string>> = { 'Riche en protéines': 'protéiné', 'Plus léger': 'léger' };

export const fitsDiet = (recipe: Recipe, prefs: readonly Preference[]) => !prefs.includes('Végétarien') || recipe.tags.includes('végé');

export const preferenceScore = (recipe: Recipe, prefs: readonly Preference[]) =>
  prefs.filter((p) => BOOSTS[p] && recipe.tags.includes(BOOSTS[p]!)).length;

// Recettes proposées, dans l'ordre : celles qui collent le mieux aux préférences d'abord, l'ordre d'origine sinon.
export function rankRecipes(recipes: Recipe[], prefs: readonly Preference[]): Recipe[] {
  return recipes
    .map((recipe, i) => ({ recipe, i, score: preferenceScore(recipe, prefs) }))
    .filter(({ recipe }) => fitsDiet(recipe, prefs))
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .map(({ recipe }) => recipe);
}

type SampleMeal = { day: number; slot: Slot; recipeId: string; prepared?: boolean };

// « Planifier pour moi » : la semaine d'exemple (créneaux, restes d'une recette batch) avec, à la place de chaque plat,
// la meilleure recette selon les préférences. Sans préférence qui change quelque chose, c'est la semaine d'exemple
// telle quelle : ses recettes passent en premier à score égal.
export function planForMe(sample: SampleMeal[], recipes: Recipe[], prefs: readonly Preference[]): SampleMeal[] {
  const dishes = [...new Set(sample.map((m) => m.recipeId))];
  const ordered = [...dishes.map((id) => recipes.find((r) => r.id === id)).filter((r): r is Recipe => !!r), ...recipes.filter((r) => !dishes.includes(r.id))];
  const ranked = rankRecipes(ordered, prefs);
  if (!ranked.length) return sample;
  const replacement = new Map(dishes.map((id, i) => [id, ranked[i % ranked.length].id]));
  return sample.map((m) => ({ ...m, recipeId: replacement.get(m.recipeId)! }));
}
