import { describe, expect, it } from '@jest/globals';
import { cleanTag, moveItem, removeItem, replaceItem, tagOptions } from './editList';

describe('formulaire de recette', () => {
  it('déplace une étape vers le haut ou le bas, sans sortir de la liste', () => {
    expect(moveItem(['a', 'b', 'c'], 2, -1)).toEqual(['a', 'c', 'b']);
    expect(moveItem(['a', 'b', 'c'], 0, -1)).toEqual(['a', 'b', 'c']);
    expect(moveItem(['a', 'b', 'c'], 2, 1)).toEqual(['a', 'b', 'c']);
  });

  it('modifie et supprime un élément', () => {
    expect(replaceItem(['a', 'b'], 1, 'B')).toEqual(['a', 'B']);
    expect(removeItem(['a', 'b'], 0)).toEqual(['b']);
  });

  it('propose les étiquettes de Mise puis les siennes, sans doublon', () => {
    const options = tagOptions([['épicé', 'rapide'], ['Épicé']], ['du dimanche']);
    expect(options.slice(-2)).toEqual(['épicé', 'du dimanche']);
    expect(options.filter((t) => t === 'rapide')).toHaveLength(1);
    expect(cleanTag('  Du   Dimanche ')).toBe('du dimanche');
    expect(cleanTag('   ')).toBeNull();
  });
});
