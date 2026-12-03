import { describe, expect, it } from '@jest/globals';
import { demoDiscover } from './discover';
import { demoStores } from './stores';

describe('services de démo', () => {
  it('trie les magasins proches par distance', async () => {
    expect((await demoStores.nearby({ latitude: 49.036, longitude: 2.076 })).map((s) => s.name)).toEqual(['Aldi', 'Auchan Supermarché', 'Lidl']);
  });

  it('cherche une idée par son nom ou un de ses ingrédients, comme le prototype', async () => {
    expect(await demoDiscover.search('')).toHaveLength(3);
    expect((await demoDiscover.search('shak')).map((r) => r.id)).toEqual(['shak']);
    expect((await demoDiscover.search('feta')).map((r) => r.id)).toEqual(['shak']);
    expect((await demoDiscover.search('citron')).map((r) => r.id)).toEqual(['dal']);
    expect(await demoDiscover.search('saumon')).toEqual([]);
  });
});
