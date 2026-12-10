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
  // Ajoutés avec les vraies recettes (phase 2). Prix d'exemple, à corriger en magasin.
  ail: { name: 'Ail (tête)', recipeName: 'Gousses d’ail', aisle: 'fruits', unit: 'pc', pack: 10, price: { aldi: 0.59, auchan: 0.65 } },
  huile: { name: 'Huile de tournesol', aisle: 'epicerie', unit: 'ml', pack: 1000, price: { aldi: 1.79, auchan: 1.99 } },
  beurre: { name: 'Beurre doux', recipeName: 'Beurre', aisle: 'frais', unit: 'g', pack: 250, price: { aldi: 2.19, auchan: 2.39 } },
  lait: { name: 'Lait demi-écrémé', recipeName: 'Lait', aisle: 'frais', unit: 'ml', pack: 1000, price: { aldi: 0.99, auchan: 1.05 } },
  farine: { name: 'Farine de blé', recipeName: 'Farine', aisle: 'epicerie', unit: 'g', pack: 1000, price: { aldi: 0.69, auchan: 0.79 } },
  cumin: { name: 'Cumin moulu', recipeName: 'Cumin', aisle: 'epicerie', unit: 'g', pack: 40, price: { aldi: 0.99, auchan: 1.29 } },
  concentre: { name: 'Concentré de tomates', aisle: 'epicerie', unit: 'g', pack: 140, show: 'cas', price: { aldi: 0.55, auchan: 0.65 } },
  boeuf: { name: 'Bœuf haché 15 %', recipeName: 'Bœuf haché', aisle: 'frais', unit: 'g', pack: 500, price: { aldi: 5.49, auchan: 5.99 } },
  lasagne: { name: 'Feuilles de lasagnes', recipeName: 'Lasagnes', aisle: 'epicerie', unit: 'g', pack: 500, price: { aldi: 0.99, auchan: 1.15 } },
  cuisse: { name: 'Cuisses de poulet', aisle: 'frais', unit: 'g', pack: 1000, price: { aldi: 3.99, auchan: 4.49 } },
  yaourt: { name: 'Yaourts nature (×4)', recipeName: 'Yaourt nature', aisle: 'frais', unit: 'g', pack: 500, price: { aldi: 0.99, auchan: 1.1 } },
  tomfraiche: { name: 'Tomates', aisle: 'fruits', unit: 'pc', pack: 1, price: { aldi: 0.35, auchan: 0.4 } },
  cube: { name: 'Bouillon cube', recipeName: 'Cube de bouillon', aisle: 'epicerie', unit: 'pc', pack: 12, price: { aldi: 0.79, auchan: 0.95 } },
  // Épicerie africaine : ce qu'Aldi et Auchan ne vendent pas (prix d'exemple). Le plantain est aussi chez Auchan.
  plantain: { name: 'Bananes plantains', recipeName: 'Bananes plantains mûres', aisle: 'fruits', unit: 'pc', pack: 1, price: { auchan: 0.99, afrique: 0.8 } },
  piment: { name: 'Piments frais', recipeName: 'Piment', aisle: 'fruits', unit: 'pc', pack: 10, price: { afrique: 1.5 } },
  huilerouge: { name: 'Huile rouge (palme)', recipeName: 'Huile rouge', aisle: 'epicerie', unit: 'ml', pack: 500, price: { afrique: 3.5 } },
  niebe: { name: 'Haricots niébé secs', recipeName: 'Haricots niébé', aisle: 'epicerie', unit: 'g', pack: 1000, price: { afrique: 3.5 } },
  telibo: { name: 'Farine de télibo (cossettes d’igname)', recipeName: 'Farine de télibo', aisle: 'epicerie', unit: 'g', pack: 1000, price: { afrique: 4.5 } },
  mais_farine: { name: 'Farine de maïs', aisle: 'epicerie', unit: 'g', pack: 1000, price: { afrique: 2.5 } },
  gari: { name: 'Gari', aisle: 'epicerie', unit: 'g', pack: 1000, price: { afrique: 3 } },
  gboma: { name: 'Gboma (surgelé)', recipeName: 'Gboma', aisle: 'fruits', unit: 'g', pack: 400, price: { afrique: 3 } },
  gombo: { name: 'Gombos (surgelés)', recipeName: 'Gombos', aisle: 'fruits', unit: 'g', pack: 500, price: { afrique: 2.8 } },
  poissonfume: { name: 'Poisson fumé', aisle: 'frais', unit: 'g', pack: 200, price: { afrique: 4.5 } },
  // Petit-déjeuner et goûter (phase 3). Prix d'exemple, à corriger en magasin.
  sucre: { name: 'Sucre en poudre', recipeName: 'Sucre', aisle: 'epicerie', unit: 'g', pack: 1000, price: { aldi: 0.99, auchan: 1.15 } },
  banane: { name: 'Bananes', recipeName: 'Banane', aisle: 'fruits', unit: 'pc', pack: 1, price: { aldi: 0.25, auchan: 0.29 } },
  avoine: { name: 'Flocons d’avoine', aisle: 'epicerie', unit: 'g', pack: 500, price: { aldi: 0.79, auchan: 0.95 } },
  cacahuete: { name: 'Beurre de cacahuète', aisle: 'epicerie', unit: 'g', pack: 350, price: { aldi: 2.29, auchan: 2.59 } },
  miel: { name: 'Miel', aisle: 'epicerie', unit: 'g', pack: 250, price: { aldi: 2.49, auchan: 2.89 } },
  pain: { name: 'Pain de mie', aisle: 'boulangerie', unit: 'pc', pack: 14, price: { aldi: 0.95, auchan: 1.09 } },
  levure: { name: 'Levure boulangère (sachets)', recipeName: 'Sachet de levure boulangère', aisle: 'epicerie', unit: 'pc', pack: 5, price: { aldi: 0.89, auchan: 1.05 } },
  cannelle: { name: 'Cannelle moulue', recipeName: 'Cannelle', aisle: 'epicerie', unit: 'g', pack: 40, price: { aldi: 0.99, auchan: 1.25 } },
};

// Recettes de départ : de vraies recettes (quantités, étapes complètes), écrites pour Mise. Les plats béninois sont
// à relire par Anaïs. Les identifiants des 7 premières ne changent jamais : des semaines planifiées pointent dessus.
export const RECIPES: Recipe[] = [
  {
    id: 'curry', name: 'Curry de pois chiches', time: 30, servings: 4, shape: 'cookie', tone: 'tertiary', source: 'demarrage',
    tags: ['batch', 'pas cher', 'végé'],
    ingredients: [
      { id: 'poischiche', qty: 800 }, { id: 'coco', qty: 400 }, { id: 'tomate', qty: 400 }, { id: 'epinard', qty: 200 },
      { id: 'oignon', qty: 1 }, { id: 'ail', qty: 2 }, { id: 'curry', qty: 30 }, { id: 'huile', qty: 15 }, { id: 'riz', qty: 300 },
    ],
    steps: [
      'Rince le riz et fais-le cuire selon le paquet.',
      'Émince l’oignon et l’ail, fais-les revenir 3 minutes dans l’huile, dans une grande casserole.',
      'Ajoute la pâte de curry et remue 1 minute pour réveiller les épices.',
      'Verse les tomates concassées, les pois chiches égouttés et le lait de coco. Laisse mijoter 15 minutes à feu doux.',
      'Ajoute les épinards à la fin : ils fondent en 2 minutes. Goûte et sale.',
      'Sers avec le riz. Le curry se garde 3 jours au frais, et se congèle très bien.',
    ],
  },
  {
    id: 'pesto', name: 'Pâtes pesto et courgettes', time: 20, servings: 2, shape: 'flower', tone: 'primary', source: 'demarrage',
    tags: ['rapide', 'végé'],
    ingredients: [
      { id: 'pates', qty: 200 }, { id: 'pesto', qty: 90 }, { id: 'courgette', qty: 2 }, { id: 'ail', qty: 1 },
      { id: 'citron', qty: 0.5 }, { id: 'huile', qty: 10 },
    ],
    steps: [
      'Porte à ébullition une grande casserole d’eau salée et fais cuire les pâtes selon le paquet.',
      'Coupe les courgettes en fines rondelles et émince l’ail.',
      'Fais-les dorer 6 minutes à feu vif dans l’huile, en remuant souvent.',
      'Garde une petite louche d’eau de cuisson, puis égoutte les pâtes.',
      'Mélange les pâtes, les courgettes et le pesto. Détends avec un peu d’eau de cuisson et le jus du demi-citron.',
    ],
  },
  {
    id: 'omelette', name: 'Omelette aux légumes', time: 15, servings: 2, shape: 'sunny', tone: 'warning', source: 'demarrage',
    tags: ['rapide', 'pas cher', 'végé', 'protéiné'],
    ingredients: [{ id: 'oeuf', qty: 4 }, { id: 'poivron', qty: 1 }, { id: 'oignon', qty: 1 }, { id: 'emmental', qty: 40 }, { id: 'beurre', qty: 15 }],
    steps: [
      'Coupe le poivron et l’oignon en petits dés.',
      'Fais-les revenir 5 minutes dans la moitié du beurre, puis réserve-les.',
      'Bats les œufs avec une pincée de sel et de poivre.',
      'Fais fondre le reste du beurre à feu moyen et verse les œufs. Pendant 1 minute, ramène les bords vers le centre avec une spatule.',
      'Quand le dessus est encore un peu baveux, ajoute les légumes et l’emmental sur une moitié, plie l’omelette et sers tout de suite.',
    ],
  },
  {
    id: 'riz', name: 'Riz sauté aux œufs', time: 20, servings: 2, shape: 'clover', tone: 'primary', source: 'demarrage',
    tags: ['pas cher', 'batch', 'rapide'],
    ingredients: [
      { id: 'riz', qty: 150 }, { id: 'oeuf', qty: 2 }, { id: 'petitpois', qty: 150 }, { id: 'carotte', qty: 1 },
      { id: 'oignon', qty: 1 }, { id: 'ail', qty: 1 }, { id: 'soja', qty: 20 }, { id: 'huile', qty: 15 },
    ],
    steps: [
      'Fais cuire le riz, ou prends du riz cuit la veille : il colle moins et saute mieux.',
      'Coupe la carotte en petits dés, émince l’oignon et l’ail.',
      'Fais-les sauter 4 minutes à feu vif dans l’huile, puis ajoute les petits pois égouttés pendant 2 minutes.',
      'Pousse les légumes sur le côté, casse les œufs dans la poêle et brouille-les 1 minute.',
      'Ajoute le riz, mélange le tout 3 minutes à feu vif et assaisonne avec la sauce soja.',
    ],
  },
  {
    id: 'soupe', name: 'Soupe de lentilles corail', time: 35, servings: 4, shape: 'clover', tone: 'secondary', source: 'demarrage',
    tags: ['pas cher', 'batch', 'végé', 'léger'],
    ingredients: [
      { id: 'lentille', qty: 250 }, { id: 'carotte', qty: 3 }, { id: 'oignon', qty: 1 }, { id: 'ail', qty: 2 },
      { id: 'cumin', qty: 5 }, { id: 'coco', qty: 200 }, { id: 'citron', qty: 0.5 }, { id: 'huile', qty: 15 },
    ],
    steps: [
      'Émince l’oignon et l’ail, coupe les carottes en rondelles.',
      'Fais-les revenir 5 minutes dans l’huile avec le cumin, dans une grande casserole.',
      'Ajoute les lentilles rincées et 1 litre d’eau. Porte à ébullition, puis laisse cuire 20 minutes à feu doux.',
      'Ajoute le lait de coco et mixe jusqu’à ce que la soupe soit bien lisse.',
      'Sale, poivre, et ajoute un filet de citron au moment de servir.',
    ],
  },
  {
    id: 'chili', name: 'Chili sin carne', time: 45, servings: 6, shape: 'sunny', tone: 'tertiary', source: 'demarrage',
    tags: ['batch', 'pas cher', 'végé', 'protéiné'],
    ingredients: [
      { id: 'haricot', qty: 1000 }, { id: 'tomate', qty: 800 }, { id: 'mais', qty: 280 }, { id: 'oignon', qty: 2 },
      { id: 'poivron', qty: 1 }, { id: 'ail', qty: 2 }, { id: 'cumin', qty: 10 }, { id: 'huile', qty: 20 }, { id: 'riz', qty: 450 },
    ],
    steps: [
      'Émince les oignons et l’ail, coupe le poivron en dés.',
      'Fais-les revenir 5 minutes dans l’huile avec le cumin.',
      'Ajoute les tomates concassées, les haricots rouges égouttés et rincés, et le maïs.',
      'Laisse mijoter 25 minutes à feu doux en remuant de temps en temps. Sale, poivre, et pimente si tu aimes.',
      'Pendant ce temps, fais cuire le riz.',
      'Sers le chili sur le riz. Il est encore meilleur le lendemain.',
    ],
  },
  {
    id: 'wraps', name: 'Wraps poulet crudités', time: 20, servings: 2, shape: 'cookie', tone: 'primary', source: 'demarrage',
    tags: ['rapide', 'protéiné', 'léger'],
    ingredients: [
      { id: 'tortilla', qty: 4 }, { id: 'poulet', qty: 250 }, { id: 'carotte', qty: 1 }, { id: 'concombre', qty: 1 },
      { id: 'yaourt', qty: 125 }, { id: 'citron', qty: 0.5 }, { id: 'huile', qty: 10 },
    ],
    steps: [
      'Mélange le yaourt avec le jus du demi-citron, du sel et du poivre : c’est ta sauce.',
      'Râpe la carotte et coupe le concombre en bâtonnets.',
      'Fais saisir les émincés de poulet 6 à 8 minutes à la poêle dans l’huile, assaisonne.',
      'Réchauffe les tortillas 20 secondes à la poêle.',
      'Étale la sauce, ajoute le poulet et les crudités, roule bien serré et coupe en deux.',
    ],
  },
  {
    id: 'lasagnes', name: 'Lasagnes à la bolognaise', time: 105, servings: 6, shape: 'flower', tone: 'tertiary', source: 'demarrage',
    tags: ['batch', 'protéiné'],
    ingredients: [
      { id: 'lasagne', qty: 300 }, { id: 'boeuf', qty: 500 }, { id: 'tomate', qty: 800 }, { id: 'concentre', qty: 30 },
      { id: 'oignon', qty: 2 }, { id: 'carotte', qty: 1 }, { id: 'ail', qty: 2 }, { id: 'huile', qty: 20 },
      { id: 'beurre', qty: 50 }, { id: 'farine', qty: 50 }, { id: 'lait', qty: 750 }, { id: 'emmental', qty: 150 },
    ],
    steps: [
      'Émince les oignons et l’ail, coupe la carotte en tout petits dés. Fais-les revenir 5 minutes dans l’huile.',
      'Ajoute la viande hachée et fais-la dorer 5 minutes en l’émiettant à la cuillère.',
      'Ajoute les tomates concassées, le concentré, du sel et du poivre. Couvre et laisse mijoter 30 minutes à feu doux.',
      'Pour la béchamel : fais fondre le beurre, ajoute la farine et remue 1 minute. Verse le lait petit à petit en fouettant, puis laisse épaissir 5 minutes. Sale et poivre.',
      'Préchauffe le four à 180 °C. Étale un peu de bolognaise au fond du plat, puis alterne feuilles de lasagnes, bolognaise et béchamel, sur 3 ou 4 couches.',
      'Termine par la béchamel et parsème d’emmental.',
      'Enfourne 40 minutes, jusqu’à ce que le dessus soit bien doré. Laisse reposer 10 minutes avant de couper.',
    ],
  },
  {
    id: 'atassi', name: 'Atassi (riz et haricots)', time: 75, servings: 4, shape: 'clover', tone: 'warning', source: 'demarrage',
    tags: ['béninois', 'pas cher', 'végé', 'protéiné'],
    ingredients: [
      { id: 'niebe', qty: 300 }, { id: 'riz', qty: 300 }, { id: 'tomate', qty: 400 }, { id: 'oignon', qty: 1 },
      { id: 'huilerouge', qty: 40 }, { id: 'piment', qty: 1 }, { id: 'cube', qty: 1 },
    ],
    steps: [
      'La veille ou au moins 2 heures avant, rince les haricots niébé et laisse-les tremper dans de l’eau froide.',
      'Égoutte-les, mets-les dans une grande marmite, couvre largement d’eau et fais cuire 40 minutes à feu moyen : ils doivent être presque tendres.',
      'Rince le riz et ajoute-le aux haricots avec une pincée de sel. L’eau doit dépasser de 2 cm : ajoute-en si besoin. Couvre et laisse cuire 20 minutes à feu doux, jusqu’à ce qu’elle soit absorbée.',
      'Pendant ce temps, fais chauffer l’huile rouge, ajoute l’oignon émincé 3 minutes, puis les tomates, le piment écrasé et le cube émietté. Laisse mijoter 15 minutes.',
      'Sers l’atassi bien chaud avec la sauce par-dessus. Avec un peu de gari parsemé, c’est encore meilleur.',
    ],
  },
  {
    id: 'telibo', name: 'Télibo et sauce légumes', time: 60, servings: 4, shape: 'cookie', tone: 'secondary', source: 'demarrage',
    tags: ['béninois'],
    ingredients: [
      { id: 'telibo', qty: 500 }, { id: 'gboma', qty: 400 }, { id: 'poissonfume', qty: 150 }, { id: 'tomate', qty: 400 },
      { id: 'oignon', qty: 2 }, { id: 'ail', qty: 2 }, { id: 'huilerouge', qty: 60 }, { id: 'piment', qty: 1 }, { id: 'cube', qty: 1 },
    ],
    steps: [
      'Fais décongeler le gboma, rince-le et presse-le pour retirer l’eau. S’il est frais, lave-le et hache-le grossièrement.',
      'Retire la peau et les arêtes du poisson fumé, puis émiette-le.',
      'Dans une marmite, fais chauffer l’huile rouge et fais revenir les oignons émincés et l’ail 3 minutes. Ajoute les tomates, le piment écrasé et le cube, et laisse cuire 10 minutes.',
      'Ajoute le poisson puis le gboma, mélange, couvre et laisse mijoter 15 minutes à feu doux. Goûte et sale.',
      'Pour le télibo : porte 1 litre d’eau à ébullition. Hors du feu, verse la farine en pluie en remuant vivement avec une spatule en bois pour éviter les grumeaux.',
      'Remets sur feu doux et travaille la pâte 3 à 5 minutes, jusqu’à ce qu’elle soit lisse et élastique. Ajoute un peu d’eau chaude si elle est trop ferme.',
      'Forme des boules avec un bol mouillé et sers avec la sauce légumes.',
    ],
  },
  {
    id: 'amiwo', name: 'Amiwo au poulet', time: 75, servings: 4, shape: 'sunny', tone: 'tertiary', source: 'demarrage',
    tags: ['béninois', 'protéiné'],
    ingredients: [
      { id: 'cuisse', qty: 1000 }, { id: 'mais_farine', qty: 400 }, { id: 'tomate', qty: 400 }, { id: 'concentre', qty: 30 },
      { id: 'oignon', qty: 2 }, { id: 'ail', qty: 3 }, { id: 'piment', qty: 1 }, { id: 'cube', qty: 1 }, { id: 'huile', qty: 60 },
    ],
    steps: [
      'Assaisonne le poulet avec l’ail écrasé, un oignon mixé, le cube émietté, du sel et du poivre. Laisse mariner 20 minutes si tu as le temps.',
      'Fais dorer les morceaux de poulet 8 minutes dans l’huile chaude, puis réserve-les.',
      'Dans la même marmite, fais revenir l’autre oignon émincé, ajoute le concentré, les tomates et le piment. Laisse cuire 10 minutes.',
      'Remets le poulet, ajoute 1 litre d’eau et laisse mijoter 25 minutes. Retire le poulet et garde-le au chaud.',
      'Verse la farine de maïs en pluie dans la sauce bouillante, en remuant sans arrêt avec une spatule en bois.',
      'Laisse cuire 10 minutes à feu doux en travaillant la pâte : elle doit devenir épaisse, lisse et bien rouge.',
      'Sers l’amiwo avec le poulet, et un peu de piment à part pour ceux qui aiment.',
    ],
  },
  {
    id: 'wo', name: 'Pâte blanche et sauce gombo', time: 50, servings: 4, shape: 'flower', tone: 'primary', source: 'demarrage',
    tags: ['béninois', 'léger'],
    ingredients: [
      { id: 'mais_farine', qty: 500 }, { id: 'gombo', qty: 400 }, { id: 'poissonfume', qty: 150 }, { id: 'tomate', qty: 400 },
      { id: 'oignon', qty: 1 }, { id: 'huilerouge', qty: 60 }, { id: 'piment', qty: 1 }, { id: 'cube', qty: 1 },
    ],
    steps: [
      'Coupe les gombos en fines rondelles, ou mixe-les rapidement si tu aimes la sauce bien gluante.',
      'Fais chauffer l’huile rouge et fais revenir l’oignon émincé 3 minutes. Ajoute les tomates, le piment écrasé et le cube, et laisse cuire 10 minutes.',
      'Ajoute 50 cl d’eau et le poisson fumé émietté, puis porte à ébullition.',
      'Ajoute les gombos et laisse cuire 8 à 10 minutes à feu moyen, sans couvrir, en remuant de temps en temps. Sale à ton goût.',
      'Pour la pâte : délaie 100 g de farine de maïs dans 30 cl d’eau froide. Porte 1 litre d’eau à ébullition et verse ce mélange en remuant : tu obtiens une bouillie.',
      'Ajoute le reste de la farine petit à petit en travaillant vigoureusement avec une spatule en bois, pendant 5 à 8 minutes, jusqu’à une pâte lisse et ferme.',
      'Forme des boules et sers avec la sauce gombo.',
    ],
  },
  {
    id: 'aloko', name: 'Aloko et moyo', time: 25, servings: 2, shape: 'sunny', tone: 'warning', source: 'demarrage',
    tags: ['béninois', 'rapide', 'végé'],
    ingredients: [
      { id: 'plantain', qty: 3 }, { id: 'huile', qty: 300 }, { id: 'tomfraiche', qty: 3 }, { id: 'oignon', qty: 1 },
      { id: 'piment', qty: 1 }, { id: 'citron', qty: 0.5 },
    ],
    steps: [
      'Prépare le moyo : coupe les tomates et l’oignon en tout petits dés et écrase le piment. Mélange avec le jus du demi-citron, une pincée de sel et une cuillère d’huile, puis laisse reposer au frais.',
      'Épluche les bananes plantains : coupe les deux bouts, entaille la peau sur la longueur et retire-la.',
      'Coupe-les en rondelles de 1 cm, en biais, et sale-les légèrement.',
      'Fais chauffer l’huile dans une poêle profonde. Fais frire les rondelles 3 à 4 minutes de chaque côté, jusqu’à ce qu’elles soient bien dorées.',
      'Égoutte-les sur du papier absorbant et sers aussitôt avec le moyo.',
    ],
  },
  {
    id: 'gari', name: 'Gari foto aux œufs', time: 25, servings: 4, shape: 'clover', tone: 'secondary', source: 'demarrage',
    tags: ['béninois', 'rapide', 'pas cher'],
    ingredients: [
      { id: 'gari', qty: 300 }, { id: 'tomate', qty: 400 }, { id: 'oignon', qty: 2 }, { id: 'huilerouge', qty: 60 },
      { id: 'piment', qty: 1 }, { id: 'cube', qty: 1 }, { id: 'oeuf', qty: 4 },
    ],
    steps: [
      'Fais chauffer l’huile rouge et fais revenir les oignons émincés 4 minutes.',
      'Ajoute les tomates, le piment écrasé et le cube, et laisse mijoter 10 minutes, jusqu’à ce que la sauce épaississe.',
      'Casse les œufs dans la sauce et remue doucement pour les brouiller, 2 minutes.',
      'Ajoute 30 cl d’eau chaude et porte à frémissement.',
      'Hors du feu, verse le gari en pluie en mélangeant à la fourchette, jusqu’à une texture moelleuse. Ajoute un peu d’eau chaude si c’est trop sec.',
      'Couvre 2 minutes pour que le gari gonfle, puis sers chaud.',
    ],
  },
  // Petit-déjeuner et goûter (phase 3) : proposés en premier pour ces repas, grâce aux étiquettes « petit-déj » et « goûter ».
  {
    id: 'porridge', name: 'Porridge banane-cacahuète', time: 10, servings: 2, shape: 'sunny', tone: 'warning', source: 'demarrage',
    tags: ['petit-déj', 'rapide', 'pas cher', 'végé'],
    ingredients: [{ id: 'avoine', qty: 120 }, { id: 'lait', qty: 400 }, { id: 'banane', qty: 2 }, { id: 'cacahuete', qty: 30 }, { id: 'miel', qty: 15 }],
    steps: [
      'Verse les flocons d’avoine et le lait dans une casserole, avec une pincée de sel.',
      'Fais chauffer à feu moyen 5 minutes en remuant, jusqu’à ce que le porridge épaississe.',
      'Écrase une banane et mélange-la au porridge hors du feu.',
      'Sers dans deux bols, avec la seconde banane en rondelles, le beurre de cacahuète et un filet de miel.',
    ],
  },
  {
    id: 'bouillie', name: 'Bouillie de maïs', time: 20, servings: 2, shape: 'cookie', tone: 'secondary', source: 'demarrage',
    tags: ['petit-déj', 'béninois', 'pas cher', 'végé'],
    ingredients: [{ id: 'mais_farine', qty: 80 }, { id: 'sucre', qty: 40 }, { id: 'lait', qty: 200 }, { id: 'citron', qty: 1 }],
    steps: [
      'Délaye la farine de maïs dans 25 cl d’eau froide, sans grumeaux.',
      'Porte 50 cl d’eau à ébullition, puis verse la farine délayée en fouettant sans arrêt.',
      'Laisse cuire 10 minutes à feu doux en remuant : la bouillie doit napper la cuillère.',
      'Hors du feu, ajoute le sucre et le jus du citron. Sers bien chaud, avec un trait de lait.',
    ],
  },
  {
    id: 'painperdu', name: 'Pain perdu à la cannelle', time: 15, servings: 2, shape: 'flower', tone: 'tertiary', source: 'demarrage',
    tags: ['petit-déj', 'goûter', 'rapide', 'pas cher', 'végé'],
    ingredients: [{ id: 'pain', qty: 4 }, { id: 'oeuf', qty: 2 }, { id: 'lait', qty: 150 }, { id: 'sucre', qty: 20 }, { id: 'cannelle', qty: 2 }, { id: 'beurre', qty: 15 }],
    steps: [
      'Bats les œufs avec le lait, le sucre et la cannelle dans une assiette creuse.',
      'Trempe les tranches de pain quelques secondes de chaque côté.',
      'Fais-les dorer dans le beurre, 2 minutes par face à feu moyen. Sers tiède.',
    ],
  },
  {
    id: 'crepes', name: 'Crêpes maison', time: 30, servings: 4, shape: 'sunny', tone: 'primary', source: 'demarrage',
    tags: ['goûter', 'pas cher', 'végé'],
    ingredients: [{ id: 'farine', qty: 250 }, { id: 'oeuf', qty: 3 }, { id: 'lait', qty: 500 }, { id: 'sucre', qty: 30 }, { id: 'huile', qty: 15 }],
    steps: [
      'Mets la farine, le sucre et une pincée de sel dans un saladier. Creuse un puits et casse les œufs au centre.',
      'Fouette en versant le lait petit à petit, puis l’huile, jusqu’à une pâte lisse.',
      'Laisse reposer au moins 30 minutes si tu as le temps : les crêpes seront plus souples.',
      'Fais cuire chaque crêpe 1 à 2 minutes par face dans une poêle chaude légèrement huilée.',
    ],
  },
  {
    id: 'yovodoko', name: 'Yovo doko (beignets)', time: 90, servings: 6, shape: 'clover', tone: 'warning', source: 'demarrage',
    tags: ['goûter', 'béninois', 'pas cher', 'végé'],
    ingredients: [{ id: 'farine', qty: 500 }, { id: 'sucre', qty: 100 }, { id: 'levure', qty: 1 }, { id: 'huile', qty: 500 }],
    steps: [
      'Mélange la farine, le sucre, la levure et une pincée de sel.',
      'Ajoute environ 35 cl d’eau tiède petit à petit, en battant à la main : la pâte doit être épaisse et collante.',
      'Couvre et laisse lever 1 heure dans un endroit tiède : elle doit doubler de volume.',
      'Fais chauffer l’huile dans une casserole profonde. Forme des boules de pâte avec les doigts mouillés et laisse-les tomber dans l’huile.',
      'Fais frire 4 à 5 minutes en les retournant, jusqu’à ce qu’elles soient bien dorées. Égoutte sur du papier absorbant.',
    ],
  },
  {
    id: 'yaourtbanane', name: 'Yaourt, banane et miel', time: 5, servings: 2, shape: 'cookie', tone: 'primary', source: 'demarrage',
    tags: ['goûter', 'petit-déj', 'rapide', 'léger', 'végé'],
    ingredients: [{ id: 'yaourt', qty: 250 }, { id: 'banane', qty: 1 }, { id: 'miel', qty: 15 }, { id: 'avoine', qty: 20 }],
    steps: ['Coupe la banane en rondelles.', 'Répartis le yaourt dans deux bols, ajoute la banane, les flocons d’avoine et un filet de miel.'],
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
  // Petit-déjeuner et goûter : affichés seulement si ces repas sont choisis dans les réglages.
  { day: 0, slot: 'matin', recipeId: 'porridge', prepared: true },
  { day: 1, slot: 'matin', recipeId: 'bouillie' },
  { day: 2, slot: 'matin', recipeId: 'porridge' },
  { day: 3, slot: 'matin', recipeId: 'painperdu' },
  { day: 4, slot: 'matin', recipeId: 'bouillie' },
  { day: 5, slot: 'matin', recipeId: 'painperdu' },
  { day: 6, slot: 'matin', recipeId: 'porridge' },
  { day: 0, slot: 'gouter', recipeId: 'yaourtbanane' },
  { day: 2, slot: 'gouter', recipeId: 'crepes' },
  { day: 3, slot: 'gouter', recipeId: 'crepes' },
  { day: 5, slot: 'gouter', recipeId: 'yovodoko' },
  { day: 6, slot: 'gouter', recipeId: 'yovodoko' },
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
