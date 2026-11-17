// Données de démonstration : mêmes recettes, ingrédients, prix, idées, semaine d'exemple et magasins que l'objet
// MiseData du prototype. Chargées une seule fois dans SQLite au premier lancement (db/seed.ts) ; pour les retirer,
// supprimer ce fichier et l'appel à `seedDemo`. Prix d'exemple par conditionnement (`pack`), chez Aldi et Auchan.

import { Ingredient, NearStore, Recipe, Slot, WeekSummary } from './model';

export const INGREDIENTS: Record<string, Ingredient> = {
  poischiche: { name: 'Pois chiches (boîte)', recipeName: 'Pois chiches', aisle: 'epicerie', unit: 'g', pack: 400, show: 'boite', price: { aldi: 0.59, auchan: 0.65 } },
  coco: { name: 'Lait de coco', aisle: 'epicerie', unit: 'ml', pack: 400, price: { aldi: 1.29, auchan: 1.42 } },
  riz: { name: 'Riz basmati', aisle: 'epicerie', unit: 'g', pack: 1000, price: { aldi: 1.99, auchan: 2.19 } },
  epinard: { name: 'Épinards frais', recipeName: 'Épinards', aisle: 'fruits', unit: 'g', pack: 400, price: { aldi: 1.79, auchan: 1.97 } },
  oignon: { name: 'Oignons', recipeName: 'Oignon', aisle: 'fruits', unit: 'pc', pack: 1, price: { aldi: 0.3, auchan: 0.33 } },
  curry: { name: 'Pâte de curry', aisle: 'epicerie', unit: 'g', pack: 190, show: 'cas', price: { aldi: 2.49, auchan: 2.74 } },
  pates: { name: 'Pâtes penne', aisle: 'epicerie', unit: 'g', pack: 500, price: { aldi: 0.79, auchan: 0.87 } },
  pesto: { name: 'Pesto alla genovese', recipeName: 'Pesto', aisle: 'epicerie', unit: 'g', pack: 190, price: { aldi: 1.49, auchan: 1.64 } },
  courgette: { name: 'Courgettes', aisle: 'fruits', unit: 'pc', pack: 1, price: { aldi: 0.75, auchan: 0.83 } },
  oeuf: { name: 'Œufs plein air', recipeName: 'Œufs', aisle: 'frais', unit: 'pc', pack: 6, price: { aldi: 1.89, auchan: 2.08 } },
  poivron: { name: 'Poivrons', recipeName: 'Poivron', aisle: 'fruits', unit: 'pc', pack: 1, price: { aldi: 0.69, auchan: 0.76 } },
  emmental: { name: 'Emmental râpé', aisle: 'frais', unit: 'g', pack: 200, price: { aldi: 1.27, auchan: 1.4 } },
  petitpois: { name: 'Petits pois (boîte)', recipeName: 'Petits pois', aisle: 'epicerie', unit: 'g', pack: 400, price: { aldi: 0.89, auchan: 0.98 } },
  soja: { name: 'Sauce soja', aisle: 'epicerie', unit: 'ml', pack: 250, price: { aldi: 1.49, auchan: 1.64 } },
  lentille: { name: 'Lentilles corail', aisle: 'epicerie', unit: 'g', pack: 500, price: { aldi: 1.79, auchan: 1.97 } },
  carotte: { name: 'Carottes', recipeName: 'Carotte', aisle: 'fruits', unit: 'pc', pack: 1, price: { aldi: 0.15, auchan: 0.17 } },
  tortilla: { name: 'Tortillas de blé', recipeName: 'Tortillas', aisle: 'boulangerie', unit: 'pc', pack: 8, price: { aldi: 1.39, auchan: 1.53 } },
  poulet: { name: 'Émincés de poulet', aisle: 'frais', unit: 'g', pack: 250, price: { aldi: 3.49, auchan: 3.84 } },
  concombre: { name: 'Concombre', aisle: 'fruits', unit: 'pc', pack: 1, price: { aldi: 0.79, auchan: 0.87 } },
  haricot: { name: 'Haricots rouges (boîte)', recipeName: 'Haricots rouges', aisle: 'epicerie', unit: 'g', pack: 500, show: 'boite', price: { aldi: 0.79, auchan: 0.87 } },
  tomate: { name: 'Tomates concassées', aisle: 'epicerie', unit: 'g', pack: 400, price: { aldi: 0.65, auchan: 0.72 } },
  mais: { name: 'Maïs doux', recipeName: 'Maïs', aisle: 'epicerie', unit: 'g', pack: 140, price: { aldi: 0.69, auchan: 0.76 } },
  citron: { name: 'Citrons', recipeName: 'Citron', aisle: 'fruits', unit: 'pc', pack: 1, price: { aldi: 0.35, auchan: 0.39 } },
  feta: { name: 'Feta', aisle: 'frais', unit: 'g', pack: 200, price: { aldi: 1.99, auchan: 2.19 } },
  champi: { name: 'Champignons de Paris', recipeName: 'Champignons', aisle: 'fruits', unit: 'g', pack: 250, price: { aldi: 1.19, auchan: 1.31 } },
  thon: { name: 'Thon au naturel', aisle: 'epicerie', unit: 'g', pack: 140, price: { aldi: 1.23, auchan: 1.35 } },
};

export const RECIPES: Recipe[] = [
  {
    id: 'curry', name: 'Curry de pois chiches', time: 25, servings: 4, shape: 'cookie', tone: 'tertiary', source: 'demarrage',
    tags: ['batch', 'pas cher', 'végé'],
    ingredients: [{ id: 'poischiche', qty: 800 }, { id: 'coco', qty: 400 }, { id: 'riz', qty: 300 }, { id: 'epinard', qty: 200 }, { id: 'oignon', qty: 1 }, { id: 'curry', qty: 30 }],
    steps: [
      'Fais revenir l’oignon émincé avec la pâte de curry pendant 3 minutes.',
      'Ajoute les pois chiches égouttés et le lait de coco, laisse mijoter 15 minutes.',
      'Incorpore les épinards à la fin et sers avec le riz.',
    ],
  },
  {
    id: 'pesto', name: 'Pâtes pesto et courgettes', time: 15, servings: 2, shape: 'flower', tone: 'primary', source: 'demarrage',
    tags: ['rapide', 'végé'],
    ingredients: [{ id: 'pates', qty: 200 }, { id: 'pesto', qty: 90 }, { id: 'courgette', qty: 2 }],
    steps: [
      'Fais cuire les pâtes.',
      'Poêle les courgettes en fines rondelles 5 minutes.',
      'Mélange le tout avec le pesto.',
    ],
  },
  {
    id: 'omelette', name: 'Omelette aux légumes', time: 15, servings: 2, shape: 'sunny', tone: 'warning', source: 'demarrage',
    tags: ['rapide', 'pas cher', 'végé'],
    ingredients: [{ id: 'oeuf', qty: 4 }, { id: 'poivron', qty: 1 }, { id: 'oignon', qty: 1 }, { id: 'emmental', qty: 30 }],
    steps: [
      'Fais revenir l’oignon et le poivron en dés 5 minutes.',
      'Verse les œufs battus, parsème d’emmental, plie l’omelette.',
    ],
  },
  {
    id: 'riz', name: 'Riz sauté aux œufs', time: 20, servings: 2, shape: 'clover', tone: 'primary', source: 'demarrage',
    tags: ['pas cher', 'batch'],
    ingredients: [{ id: 'riz', qty: 150 }, { id: 'oeuf', qty: 2 }, { id: 'petitpois', qty: 150 }, { id: 'oignon', qty: 1 }, { id: 'soja', qty: 20 }],
    steps: [
      'Utilise du riz cuit la veille si possible.',
      'Saute l’oignon et les petits pois, ajoute le riz puis les œufs brouillés.',
      'Assaisonne avec la sauce soja.',
    ],
  },
  {
    id: 'soupe', name: 'Soupe de lentilles corail', time: 30, servings: 4, shape: 'clover', tone: 'secondary', source: 'demarrage',
    tags: ['pas cher', 'batch', 'végé'],
    ingredients: [{ id: 'lentille', qty: 250 }, { id: 'carotte', qty: 3 }, { id: 'oignon', qty: 1 }, { id: 'coco', qty: 200 }],
    steps: [
      'Fais revenir l’oignon et les carottes en dés.',
      'Ajoute les lentilles et 1 litre d’eau, cuis 20 minutes.',
      'Mixe avec le lait de coco.',
    ],
  },
  {
    id: 'chili', name: 'Chili sin carne', time: 40, servings: 6, shape: 'sunny', tone: 'tertiary', source: 'demarrage',
    tags: ['batch', 'pas cher', 'végé'],
    ingredients: [{ id: 'haricot', qty: 1000 }, { id: 'tomate', qty: 800 }, { id: 'mais', qty: 280 }, { id: 'oignon', qty: 2 }, { id: 'riz', qty: 450 }],
    steps: [
      'Fais revenir les oignons.',
      'Ajoute haricots, tomates et maïs, laisse mijoter 25 minutes.',
      'Sers avec le riz.',
    ],
  },
  {
    id: 'wraps', name: 'Wraps poulet crudités', time: 20, servings: 2, shape: 'cookie', tone: 'primary', source: 'demarrage',
    tags: ['rapide'],
    ingredients: [{ id: 'tortilla', qty: 4 }, { id: 'poulet', qty: 250 }, { id: 'carotte', qty: 1 }, { id: 'concombre', qty: 1 }],
    steps: [
      'Saisis les émincés de poulet 6 minutes.',
      'Garnis les tortillas de poulet, carotte râpée et concombre, roule.',
    ],
  },
];

// Idées de l'écran Découvrir : exemples du prototype, servis par services/discover.ts en attendant l'API (phase 8).
export const DISCOVER_RECIPES: Recipe[] = [
  {
    id: 'dal', name: 'Dal de lentilles au citron', time: 35, servings: 4, shape: 'clover', tone: 'secondary', source: 'decouvrir', featured: true,
    tags: ['pas cher', 'végé', 'batch'],
    ingredients: [{ id: 'lentille', qty: 300 }, { id: 'coco', qty: 200 }, { id: 'oignon', qty: 1 }, { id: 'curry', qty: 20 }, { id: 'citron', qty: 1 }, { id: 'riz', qty: 300 }],
    steps: [
      'Fais revenir l’oignon avec la pâte de curry.',
      'Ajoute les lentilles, le lait de coco et 70 cl d’eau, cuis 20 minutes.',
      'Termine avec le jus de citron, sers avec le riz.',
    ],
  },
  {
    id: 'shak', name: 'Shakshuka', time: 25, servings: 2, shape: 'sunny', tone: 'tertiary', source: 'decouvrir',
    tags: ['végé'],
    ingredients: [{ id: 'tomate', qty: 400 }, { id: 'poivron', qty: 1 }, { id: 'oignon', qty: 1 }, { id: 'oeuf', qty: 4 }, { id: 'feta', qty: 50 }],
    steps: [
      'Fais compoter l’oignon, le poivron et les tomates 10 minutes.',
      'Creuse 4 puits, casse les œufs, couvre 6 minutes.',
      'Émiette la feta avant de servir.',
    ],
  },
  {
    id: 'bibim', name: 'Bibimbap express', time: 30, servings: 2, shape: 'flower', tone: 'primary', source: 'decouvrir',
    tags: ['rapide'],
    ingredients: [{ id: 'riz', qty: 200 }, { id: 'oeuf', qty: 2 }, { id: 'carotte', qty: 2 }, { id: 'epinard', qty: 150 }, { id: 'champi', qty: 250 }, { id: 'soja', qty: 30 }],
    steps: [
      'Cuis le riz.',
      'Saute séparément carottes en bâtonnets, épinards et champignons.',
      'Dispose sur le riz avec un œuf au plat et la sauce soja.',
    ],
  },
];

// Semaine d'exemple de « Planifier pour moi » (11 repas), comme SAMPLE dans le prototype.
// Jour 0 = lundi ; `prepared` : repas déjà marqué comme préparé.
export const SAMPLE_WEEK: { day: number; slot: Slot; recipeId: string; prepared?: boolean }[] = [
  { day: 0, slot: 'midi', recipeId: 'curry', prepared: true },
  { day: 0, slot: 'soir', recipeId: 'pesto' },
  { day: 1, slot: 'midi', recipeId: 'curry' },
  { day: 2, slot: 'midi', recipeId: 'soupe' },
  { day: 2, slot: 'soir', recipeId: 'omelette' },
  { day: 3, slot: 'midi', recipeId: 'soupe' },
  { day: 3, slot: 'soir', recipeId: 'riz' },
  { day: 4, slot: 'midi', recipeId: 'chili' },
  { day: 5, slot: 'midi', recipeId: 'chili' },
  { day: 5, slot: 'soir', recipeId: 'wraps' },
  { day: 6, slot: 'soir', recipeId: 'riz' },
];

// Supermarchés autour de la position simulée du prototype (x, y en % de la carte illustrée).
export const NEAR_STORES: NearStore[] = [
  { id: 'n1', brand: 'aldi', name: 'Aldi', address: '14 av. des Tilleuls', distance: 650, open: 'Ouvert · ferme à 20 h', x: 31, y: 36 },
  { id: 'n2', brand: 'auchan', name: 'Auchan Supermarché', address: '5 bd du Parc', distance: 1200, open: 'Ouvert · ferme à 21 h', x: 20, y: 76 },
  { id: 'n3', brand: 'lidl', name: 'Lidl', address: '38 rue des Écoles', distance: 2100, open: 'Ouvert · ferme à 20 h 30', x: 84, y: 28 },
];

// Historique de démo du Bilan : les 4 semaines terminées avant le premier lancement (de la plus ancienne à la plus récente),
// avec les chiffres du prototype (5, 6, 6 puis 9 repas préparés sur 12). Seule la dernière a un budget (36,80 €) et une série
// (4 jours) dans le prototype ; les autres restent sans chiffre plutôt que d'en inventer.
export const DEMO_HISTORY: Omit<WeekSummary, 'weekStart'>[] = [
  { planned: 12, prepared: 5, spent: null, budget: 40, streak: null, demo: true },
  { planned: 12, prepared: 6, spent: null, budget: 40, streak: null, demo: true },
  { planned: 12, prepared: 6, spent: null, budget: 40, streak: null, demo: true },
  { planned: 12, prepared: 9, spent: 36.8, budget: 40, streak: 4, demo: true },
];
