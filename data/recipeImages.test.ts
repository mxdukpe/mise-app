import { describe, expect, it } from '@jest/globals';
import { recipeImage } from './recipeImages';

describe('recipeImage', () => {
  it('donne une adresse https telle quelle', () => {
    expect(recipeImage('https://assets.afcdn.com/x.jpg')).toEqual({ uri: 'https://assets.afcdn.com/x.jpg' });
  });
  it('refuse le reste : rien, http, data:, clé inconnue', () => {
    expect(recipeImage(undefined)).toBeNull();
    expect(recipeImage('http://exemple.fr/x.jpg')).toBeNull();
    expect(recipeImage('data:image/png;base64,AAAA')).toBeNull();
    expect(recipeImage('app:inconnue')).toBeNull();
  });
});
