import { Recipe, Slot } from '../../data/model';
import { Preference } from './settings';

// Préférences qui guident les propositions de Mise (« Planifier pour moi », « Choisir une recette »), par l'étiquette
// des recettes. « Végétarien » écarte les recettes sans l'étiquette « végé » ; « Riche en protéines » et « Plus léger »
// font passer d'abord les recettes qui l'ont, sans rien cacher. Pas de calories : la charte de Mise n'en affiche pas.
// Une préférence écrite à la main (« Épicé ») fait passer d'abord les recettes qui ont l'étiquette du même nom.
// Les autres préférences (sans porc, halal…) n'ont pas encore de données dans les recettes : elles sont gardées sans effet.
const BOOSTS: Record<string, string> = { 'Riche en protéines': 'protéiné', 'Plus léger': 'léger' };
const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const boostTag = (p: Preference) => fold(BOOSTS[p] ?? p);

export const fitsDiet = (recipe: Recipe, prefs: readonly Preference[]) => !prefs.includes('Végétarien') || recipe.tags.includes('végé');

export const preferenceScore = (recipe: Recipe, prefs: readonly Preference[]) => {
  const tags = recipe.tags.map(fold);
  return prefs.filter((p) => tags.includes(boostTag(p))).length;
};

// Recettes faites pour un repas : l'étiquette « petit-déj » ou « goûter » pour ces deux-là ; pour midi et le dîner,
// les recettes qui n'ont aucune des deux.
const SLOT_TAG: Partial<Record<Slot, string>> = { matin: 'petit-déj', gouter: 'goûter' };
const LIGHT_MEAL_TAGS = Object.values(SLOT_TAG);
export const fitsSlot = (recipe: Recipe, slot: Slot) => {
  const tag = SLOT_TAG[slot];
  return tag ? recipe.tags.includes(tag) : !recipe.tags.some((t) => LIGHT_MEAL_TAGS.includes(t));
};

// Recettes proposées, dans l'ordre : pour un repas donné, celles qui lui conviennent d'abord ; puis celles qui collent
// le mieux aux préférences ; l'ordre d'origine sinon. Rien n'est caché, sauf ce que « Végétarien » écarte.
export function rankRecipes(recipes: Recipe[], prefs: readonly Preference[], slot?: Slot): Recipe[] {
  return recipes
    .map((recipe, i) => ({ recipe, i, score: preferenceScore(recipe, prefs), fits: slot && fitsSlot(recipe, slot) ? 1 : 0 }))
    .filter(({ recipe }) => fitsDiet(recipe, prefs))
    .sort((a, b) => b.fits - a.fits || b.score - a.score || a.i - b.i)
    .map(({ recipe }) => recipe);
}

type SampleMeal = { day: number; slot: Slot; recipeId: string; prepared?: boolean };

// « Planifier pour moi » : la semaine d'exemple (créneaux, restes d'une recette batch) avec, à la place de chaque plat,
// la meilleure recette selon les préférences, prise parmi celles qui conviennent à ce repas (un petit-déj reste un
// petit-déj). Sans préférence qui change quelque chose, c'est la semaine d'exemple telle quelle.
export function planForMe(sample: SampleMeal[], recipes: Recipe[], prefs: readonly Preference[]): SampleMeal[] {
  const replacement = new Map<string, string>();
  for (const kind of ['matin', 'gouter', 'midi'] as Slot[]) {
    const ofKind = (slot: Slot) => (kind === 'midi' ? slot === 'midi' || slot === 'soir' : slot === kind);
    const dishes = [...new Set(sample.filter((m) => ofKind(m.slot)).map((m) => m.recipeId))];
    const known = dishes.map((id) => recipes.find((r) => r.id === id)).filter((r): r is Recipe => !!r);
    const others = recipes.filter((r) => !dishes.includes(r.id) && fitsSlot(r, kind));
    const ranked = rankRecipes([...known, ...others], prefs);
    dishes.forEach((id, i) => {
      if (ranked.length && !replacement.has(id)) replacement.set(id, ranked[i % ranked.length].id);
    });
  }
  return sample.map((m) => ({ ...m, recipeId: replacement.get(m.recipeId) ?? m.recipeId }));
}
