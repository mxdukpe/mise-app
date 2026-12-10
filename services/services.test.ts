import { describe, expect, it, jest } from '@jest/globals';
import { demoDiscover, toIngredient, toRecipe } from './discover';
import { demoStores } from './stores';

// Le vrai client Supabase ouvre une base SQLite au chargement : inutile (et impossible) dans Jest.
// jest.mock est remonté avant les imports par Babel.
jest.mock('./supabase', () => ({ supabase: {} }));

describe('services de démo', () => {
  it('trie les magasins proches par distance', async () => {
    expect((await demoStores.nearby({ latitude: 49.036, longitude: 2.076 })).map((s) => s.name)).toEqual(['Aldi', 'Auchan Supermarché', 'Lidl']);
  });

  it('cherche une idée par son nom ou un de ses ingrédients, comme le prototype', async () => {
    const ids = async (q: string) => (await demoDiscover.search(q)).recipes.map((r) => r.id);
    expect(await ids('')).toHaveLength(3);
    expect(await ids('shak')).toEqual(['shak']);
    expect(await ids('feta')).toEqual(['shak']);
    expect(await ids('citron')).toEqual(['dal']);
    expect(await ids('BIBIMBAP')).toEqual(['bibim']); // sans tenir compte des majuscules ni des accents
    expect(await ids('saumon')).toEqual([]);
  });

  it('lit une ligne du catalogue Supabase comme une recette et un ingrédient de Mise', () => {
    expect(
      toRecipe({ id: 'mafe', name: 'Mafé au poulet', time: 70, servings: 4, shape: 'cookie', tone: 'tertiary', tags: ['africain'], ingredients: [{ id: 'cuisse', qty: 1000 }], steps: ['Fais dorer.'], image: null }),
    ).toEqual({ id: 'mafe', name: 'Mafé au poulet', time: 70, servings: 4, shape: 'cookie', tone: 'tertiary', tags: ['africain'], ingredients: [{ id: 'cuisse', qty: 1000 }], steps: ['Fais dorer.'], source: 'decouvrir' });
    // Postgres renvoie les nombres « numeric » en texte : la taille du conditionnement redevient un nombre.
    expect(
      toIngredient({ id: 'moutarde', name: 'Moutarde de Dijon', recipe_name: 'Moutarde', aisle: 'epicerie', unit: 'g', pack: '370' as unknown as number, show: 'cas', price: { aldi: 0.79 } }),
    ).toEqual({ name: 'Moutarde de Dijon', recipeName: 'Moutarde', aisle: 'epicerie', unit: 'g', pack: 370, show: 'cas', price: { aldi: 0.79 } });
  });
});
