import { describe, expect, it } from '@jest/globals';
import { RECIPES, SAMPLE_WEEK } from '../../data/demo';
import { fitsDiet, planForMe, rankRecipes } from './preferences';

const ids = (meals: { recipeId: string }[]) => [...new Set(meals.map((m) => m.recipeId))];

describe('préférences alimentaires', () => {
  it('écarte les recettes sans « végé » pour un régime végétarien', () => {
    const wraps = RECIPES.find((r) => r.id === 'wraps')!;
    expect(fitsDiet(wraps, ['Végétarien'])).toBe(false);
    expect(fitsDiet(wraps, ['Sans gluten'])).toBe(true);
    expect(rankRecipes(RECIPES, ['Végétarien']).every((r) => r.tags.includes('végé'))).toBe(true);
  });

  it('fait passer d’abord les recettes riches en protéines, sans en cacher', () => {
    const ranked = rankRecipes(RECIPES, ['Riche en protéines']);
    expect(ranked).toHaveLength(RECIPES.length);
    const firstOther = ranked.findIndex((r) => !r.tags.includes('protéiné'));
    expect(ranked.slice(firstOther).some((r) => r.tags.includes('protéiné'))).toBe(false);
  });

  it('garde la semaine d’exemple sans préférence qui change quelque chose', () => {
    expect(planForMe(SAMPLE_WEEK, RECIPES, [])).toEqual(SAMPLE_WEEK);
    expect(planForMe(SAMPLE_WEEK, RECIPES, ['Sans porc'])).toEqual(SAMPLE_WEEK);
  });

  it('remplace les plats qui ne conviennent pas, en gardant les créneaux et les restes', () => {
    const plan = planForMe(SAMPLE_WEEK, RECIPES, ['Végétarien']);
    expect(plan.map(({ day, slot }) => [day, slot])).toEqual(SAMPLE_WEEK.map(({ day, slot }) => [day, slot]));
    expect(ids(plan).every((id) => RECIPES.find((r) => r.id === id)!.tags.includes('végé'))).toBe(true);
    expect(ids(plan)).toHaveLength(ids(SAMPLE_WEEK).length); // un plat différent par plat d'origine
    // Le curry revient mardi comme dans la semaine d'exemple : la même recette reste sur ces deux créneaux.
    expect(plan[0].recipeId).toBe(plan[2].recipeId);
  });

  it('met les recettes riches en protéines dans la semaine quand on le demande', () => {
    const plan = planForMe(SAMPLE_WEEK, RECIPES, ['Riche en protéines']);
    // Toutes les recettes protéinées passent avant les autres (il y en a moins que de plats dans la semaine).
    const protein = RECIPES.filter((r) => r.tags.includes('protéiné')).map((r) => r.id);
    expect(ids(plan)).toEqual(expect.arrayContaining(protein.slice(0, ids(SAMPLE_WEEK).length)));
  });
});
