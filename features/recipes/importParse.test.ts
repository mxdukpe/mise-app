import { describe, expect, it } from '@jest/globals';
import { INGREDIENTS } from '../../data/demo';
import { cleanText, guessAisle, matchIngredient, parseDuration, parseIngredientLine, parseYield, toDraft } from './importParse';

describe('lecture d’une recette importée', () => {
  it('lit les durées et les portions de schema.org', () => {
    expect(parseDuration('PT2H5M')).toBe(125);
    expect(parseDuration('PT15M')).toBe(15);
    expect(parseDuration('P0DT1H')).toBe(60);
    expect(parseDuration(undefined)).toBeNull();
    expect(parseYield('8 personnes')).toBe(8);
    expect(parseYield(['1'])).toBe(1);
    expect(parseYield('6')).toBe(6);
    expect(parseYield('')).toBeNull();
  });

  it('nettoie le texte des étapes', () => {
    expect(cleanText('Faire revenir l&#39;ail<br/> dans  l&apos;huile&nbsp;!')).toBe('Faire revenir l’ail dans l’huile !');
  });

  // Lignes vraiment renvoyées par Marmiton, Cuisine AZ et Demotivateur lors du test du 2026-12-10.
  it.each([
    ['1 paquet de lasagnes', { qty: 1, measure: 'pc', container: 'paquet', name: 'Lasagnes' }],
    ['3 oignons jaunes', { qty: 3, measure: 'pc', container: null, name: 'Oignons jaunes' }],
    ['2 gousses d\'ail', { qty: 2, measure: 'pc', container: null, name: 'Gousses d’ail' }],
    ['1.5 kg Pomme de terre à chair ferme', { qty: 1500, measure: 'g', name: 'Pomme de terre à chair ferme' }],
    ['300 g Blanc(s) de poulet ', { qty: 300, measure: 'g', name: 'Blancs de poulet' }],
    ['750 g de patate douce', { qty: 750, measure: 'g', name: 'Patate douce' }],
    ['½   briquette lait de coco', { qty: 0.5, measure: 'pc', container: 'briquette', name: 'Lait de coco' }],
    ['1  grosse boîte pois chiches', { qty: 1, measure: 'pc', container: 'boîte', name: 'Pois chiches' }],
    ['50 cl de lait', { qty: 500, measure: 'ml', name: 'Lait' }],
    ['2 c. à soupe d\'huile d\'olive', { qty: 30, measure: 'cas', name: 'Huile d’olive' }],
    ['2 tbsp cream (or 1 ½ tbsp milk) ((Note 1))', { qty: 30, measure: 'cas' }],
    ['9 à 12 feuilles de lasagnes', { qty: 9, measure: 'pc', counted: 'feuille', name: 'Lasagnes' }],
    ['1 branche de céleri', { qty: 1, measure: 'pc', container: null, counted: 'branche', name: 'Céleri' }],
  ])('lit « %s »', (line, expected) => {
    expect(parseIngredientLine(line)).toMatchObject(expected);
  });

  it('ignore le sel, le poivre et l’eau', () => {
    expect(parseIngredientLine('Sel, poivre')).toBeNull();
    expect(parseIngredientLine('1 pincée de sel')).toBeNull();
    expect(parseIngredientLine('Salt and pepper')).not.toBeNull(); // en anglais : gardé, l'utilisatrice corrige
    expect(parseIngredientLine('50 cl d’eau')).toBeNull();
  });

  it('relie un nom au bon ingrédient du catalogue', () => {
    expect(matchIngredient('Lait de coco', INGREDIENTS)).toBe('coco');
    expect(matchIngredient('Lait', INGREDIENTS)).toBe('lait');
    expect(matchIngredient('Oignons jaunes', INGREDIENTS)).toBe('oignon');
    expect(matchIngredient('Gousses d’ail', INGREDIENTS)).toBe('ail');
    expect(matchIngredient('Pois chiches', INGREDIENTS)).toBe('poischiche');
    expect(matchIngredient('Viande hachée', INGREDIENTS)).toBe('boeuf');
    expect(matchIngredient('Spaghetti', INGREDIENTS)).toBe('pates');
    expect(matchIngredient('Œufs', INGREDIENTS)).toBe('oeuf');
    expect(matchIngredient('Huile d’olive', INGREDIENTS)).toBeNull();
    expect(matchIngredient('Reblochon', INGREDIENTS)).toBeNull();
  });

  it('devine le rayon d’un nouvel ingrédient', () => {
    expect(guessAisle('Reblochon')).toBe('frais');
    expect(guessAisle('Patate douce')).toBe('fruits');
    expect(guessAisle('Huile d’olive')).toBe('epicerie');
  });

  it('fait un brouillon de recette Mise', () => {
    const draft = toDraft(
      {
        url: 'https://www.marmiton.org/recettes/recette_lasagnes-a-la-bolognaise_18215.aspx',
        name: 'Lasagnes à la bolognaise : la meilleure recette',
        recipeYield: '8 personnes',
        totalTime: 'PT2H5M',
        ingredients: ['1 paquet de lasagnes', '3 oignons jaunes', '2 gousses d\'ail', '1 branche de céleri', '500 g de viande hachée', 'Sel, poivre', '1 oignon'],
        steps: ['Faire revenir l&#39;ail.', ' '],
        image: 'https://assets.afcdn.com/recipe/x.jpg',
      },
      INGREDIENTS,
      1,
    );
    expect(draft).toMatchObject({ name: 'Lasagnes à la bolognaise', time: 125, servings: 8, steps: ['Faire revenir l’ail.'], image: 'https://assets.afcdn.com/recipe/x.jpg' });
    expect(draft.skipped).toEqual(['Sel, poivre']);
    // Un paquet de lasagnes = un conditionnement (500 g) ; les 2 lignes d'oignons n'en font qu'une.
    expect(draft.ingredients).toEqual(
      expect.arrayContaining([{ id: 'lasagne', qty: 500 }, { id: 'oignon', qty: 4 }, { id: 'ail', qty: 2 }, { id: 'boeuf', qty: 500 }]),
    );
    const celeri = Object.entries(draft.drafts).find(([, i]) => i.name === 'Céleri (branche)');
    expect(celeri?.[1]).toMatchObject({ unit: 'pc', pack: 1, aisle: 'fruits', price: {} });
    expect(draft.ingredients.some((i) => i.id === celeri?.[0])).toBe(true);
  });

  it('ne garde une photo qu’en https', () => {
    const d = toDraft({ url: 'https://x.fr/r', name: 'R', ingredients: [], steps: [], image: 'http://x.fr/a.jpg' }, INGREDIENTS);
    expect(d.image).toBeUndefined();
  });
});
