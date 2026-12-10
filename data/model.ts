// Modèle de données de Mise (voir docs/technique/architecture.md §4). Les valeurs vivent dans SQLite (db/) ;
// les données de démonstration de premier lancement sont dans data/demo.ts.

// Aldi et Auchan ont leurs propres prix d'exemple ; Lidl et Carrefour reprennent ceux d'une enseigne proche
// (ESTIMATED_FROM) tant que personne ne les a corrigés en rayon.
export type StoreId = 'aldi' | 'auchan' | 'lidl' | 'carrefour';
// Où un ingrédient s'achète : une enseigne de la liste, ou l'épicerie africaine pour ce qu'Aldi et Auchan ne vendent
// pas (farine de télibo, gari, gombo…). L'épicerie n'est pas une enseigne qu'on choisit pour sa liste.
export type Shop = StoreId | 'afrique';
export type Unit = 'g' | 'ml' | 'pc';
export type Aisle = 'fruits' | 'epicerie' | 'frais' | 'boulangerie';
// Repas de la journée. Les identifiants « midi » et « soir » datent de la première version : on les garde pour les
// plannings déjà enregistrés ; « soir » s'affiche « Dîner ».
export type Slot = 'matin' | 'midi' | 'gouter' | 'soir';

export type IngredientId = string;

export type Ingredient = {
  name: string; // nom en liste de courses
  recipeName?: string; // nom affiché dans une recette, s'il diffère
  aisle: Aisle;
  unit: Unit;
  pack: number; // taille du conditionnement, dans l'unité de base
  show?: 'boite' | 'cas'; // affichage en boîtes ou en cuillères à soupe dans une recette
  price: Partial<Record<Shop, number>>; // prix de base d'un conditionnement, là où il se vend
};

export type RecipeIngredient = { id: IngredientId; qty: number };

export type RecipeShape = 'flower' | 'cookie' | 'clover' | 'sunny';
export type RecipeTone = 'primary' | 'secondary' | 'tertiary' | 'warning';
// D'où vient la recette : carnet de démarrage, créée par l'utilisatrice, ajoutée depuis Découvrir, importée
// depuis un lien (Marmiton…).
export type RecipeSource = 'demarrage' | 'perso' | 'decouvrir' | 'lien';

export type Recipe = {
  id: string;
  name: string;
  time: number;
  servings: number;
  shape: RecipeShape;
  tone: RecipeTone;
  tags: string[];
  ingredients: RecipeIngredient[];
  steps: string[];
  source: RecipeSource;
  // Photo : `app:<clé>` pour une photo livrée avec l'app (data/recipeImages.ts), ou une adresse https.
  image?: string;
  sourceUrl?: string; // page d'origine d'une recette importée depuis un lien
  featured?: boolean; // « Idée du jour » de l'écran Découvrir
};

// Supermarché autour de la position (services/stores.ts).
export type NearStore = {
  id: string;
  brand: string; // 'aldi', 'auchan', ou une enseigne sans prix dans Mise (Lidl)
  name: string;
  address: string;
  distance: number; // en mètres
  open: string; // « Ouvert · ferme à 20 h »
  x: number; // position sur la carte illustrée, en %
  y: number;
  latitude?: number; // magasins réels (OpenStreetMap) : pour l'itinéraire
  longitude?: number;
};

// Bilan d'une semaine terminée. `demo` : historique d'exemple chargé au premier lancement.
export type WeekSummary = {
  weekStart: string; // lundi, « 2026-10-19 »
  planned: number;
  prepared: number;
  spent: number | null; // coût prévu de la semaine, inconnu pour une semaine de démo sans chiffre dans le prototype
  budget: number;
  streak: number | null;
  demo: boolean;
};

// Enseignes dont Mise connaît les prix et l'ordre des rayons.
export const STORES: Record<StoreId, string> = { aldi: 'Aldi', auchan: 'Auchan', lidl: 'Lidl', carrefour: 'Carrefour' };

// Enseignes sans prix à elles : leurs prix sont estimés d'après une enseigne de même gamme.
export const ESTIMATED_FROM: Partial<Record<StoreId, StoreId>> = { lidl: 'aldi', carrefour: 'auchan' };
export const isEstimated = (store: StoreId) => store in ESTIMATED_FROM;

// Prix de base d'un conditionnement dans un magasin : le sien, sinon celui de l'enseigne qui sert d'estimation.
export function basePrice(ingredient: Ingredient, shop: Shop): number | undefined {
  const own = ingredient.price[shop];
  if (own != null || shop === 'afrique') return own;
  const from = ESTIMATED_FROM[shop];
  return from ? ingredient.price[from] : undefined;
}
export const SHOPS: Record<Shop, string> = { ...STORES, afrique: 'Épicerie africaine' };

// Où acheter un ingrédient quand la liste est faite pour `store` : dans ce magasin s'il le vend (ou si personne
// d'autre ne le vend), sinon à l'épicerie africaine.
export const shopFor = (ingredient: Ingredient, store: StoreId): Shop =>
  basePrice(ingredient, store) != null || ingredient.price.afrique == null ? store : 'afrique';

export const AISLES: Record<Aisle, string> = {
  fruits: 'Fruits et légumes',
  epicerie: 'Épicerie',
  frais: 'Frais',
  boulangerie: 'Boulangerie',
};

// Ordre des rayons dans chaque magasin, comme dans le prototype.
export const AISLE_ORDER: Record<StoreId, Aisle[]> = {
  aldi: ['epicerie', 'frais', 'fruits', 'boulangerie'],
  auchan: ['fruits', 'frais', 'epicerie', 'boulangerie'],
  lidl: ['fruits', 'boulangerie', 'frais', 'epicerie'],
  carrefour: ['fruits', 'frais', 'epicerie', 'boulangerie'],
};
