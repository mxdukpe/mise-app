import { Aisle, Ingredient, IngredientId, RecipeIngredient, Unit } from '../../data/model';

// Recette lue sur un site (Marmiton, Cuisine AZ…) par l'Edge Function import-recipe : les champs du bloc
// schema.org/Recipe de la page, presque bruts. Ce fichier les transforme en brouillon de recette Mise.
export type ImportedRecipe = {
  url: string;
  name: string;
  recipeYield?: unknown;
  totalTime?: string;
  prepTime?: string;
  cookTime?: string;
  ingredients: string[];
  steps: string[];
  image?: string;
};

// Brouillon prêt pour le formulaire « Nouvelle recette » : ingrédients reliés au catalogue quand c'est possible,
// nouveaux ingrédients (sans prix : à indiquer en magasin) pour le reste, lignes ignorées (sel, poivre, eau).
export type RecipeDraft = {
  name: string;
  time: number | null;
  servings: number | null;
  steps: string[];
  image?: string;
  sourceUrl: string;
  ingredients: RecipeIngredient[];
  drafts: Record<IngredientId, Ingredient>;
  skipped: string[];
};

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '’', nbsp: ' ', rsquo: '’', lsquo: '‘', eacute: 'é', egrave: 'è', agrave: 'à', ccedil: 'ç', ocirc: 'ô', ecirc: 'ê', oelig: 'œ', deg: '°' };

// Texte lisible : sans balises HTML, entités décodées, espaces normalisés.
export function cleanText(s: string): string {
  return s
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m)
    .replace(/'/g, '’')
    .replace(/\s+/g, ' ')
    .trim();
}

// Durée ISO 8601 (« PT1H25M ») → minutes, ou null.
export function parseDuration(iso?: string): number | null {
  const m = iso?.match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?/i);
  if (!m) return null;
  const minutes = Number(m[1] ?? 0) * 1440 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0);
  return minutes > 0 ? minutes : null;
}

// « 8 personnes », ["4"], 6 → nombre de portions, ou null.
export function parseYield(y: unknown): number | null {
  const first = Array.isArray(y) ? y[0] : y;
  const n = parseInt(String(first ?? ''), 10);
  return n > 0 && n <= 50 ? n : null;
}

const FRACTIONS: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 };
const WORDS: Record<string, number> = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6 };

// Mesures reconnues après la quantité, et ce qu'elles valent.
type Measure = 'g' | 'ml' | 'cas' | 'cac' | 'pincee' | 'pc';
const UNITS: [RegExp, Measure, number, boolean][] = [
  // [motif, mesure, multiplicateur, contenant (un paquet, une boîte…)]
  [/^(kg|kilos?|kilogrammes?)\b/i, 'g', 1000, false],
  [/^(g|gr|grammes?)\b/i, 'g', 1, false],
  [/^(l|litres?)\b/i, 'ml', 1000, false],
  [/^(dl)\b/i, 'ml', 100, false],
  [/^(cl)\b/i, 'ml', 10, false],
  [/^(ml)\b/i, 'ml', 1, false],
  [/^(c\.?\s?à\s?s\.?|c\.?\s?a\s?s\.?|cs|cuill?(?:è|e)res?\s+à\s+soupe|c\.?\s?à\s?soupe|tbsp)(?=\s|$)/i, 'cas', 15, false],
  [/^(c\.?\s?à\s?c\.?|c\.?\s?a\s?c\.?|cc|cuill?(?:è|e)res?\s+à\s+café|c\.?\s?à\s?café|tsp)(?=\s|$)/i, 'cac', 5, false],
  [/^(pincées?)\b/i, 'pincee', 1, false],
  [/^(boîtes?|boites?|paquets?|sachets?|briquettes?|pots?|conserves?|bocaux|bocal|barquettes?)\b/i, 'pc', 1, true],
  [/^(pièces?\(s\)|pièces?)(?=\s|$)/i, 'pc', 1, false],
];
// Mots de comptage (« 1 branche de céleri ») : retirés du nom et ajoutés entre parenthèses, sans changer la quantité.
// « Gousses » reste dans le nom : c'est ainsi que le catalogue appelle l'ail en recette.
const COUNT = /^(morceaux?|tranches?(?:\(s\))?|branches?|brins?|bottes?|feuilles?|verres?|tasses?)\s+(?:de\s+|d’)?/i;

export type ParsedLine = { qty: number; measure: Measure; container: string | null; counted?: string | null; name: string };

const SKIP = /^(sel|poivre|sel et poivre|sel, poivre|eau|eau chaude|eau froide|eau tiède|glaçons?)(\s|$|,)/i;

// « 2 gousses d’ail », « ½ briquette lait de coco », « 300 g Blanc(s) de poulet » → quantité, mesure, nom.
// null pour ce qu'on ne met pas dans une liste de courses (sel, poivre, eau).
export function parseIngredientLine(raw: string): ParsedLine | null {
  let s = cleanText(raw).replace(/\(\s*(note|facultatif|optionnel)[^)]*\)/gi, '');
  let qty: number | null = null;
  const num = s.match(/^(\d+(?:[.,]\d+)?)?\s*([½¼¾⅓⅔])?(?:\s*\/\s*(\d+))?/);
  if (num && (num[1] || num[2])) {
    const whole = num[1] ? parseFloat(num[1].replace(',', '.')) : 0;
    qty = num[3] ? whole / Number(num[3]) : whole + (num[2] ? FRACTIONS[num[2]] : 0);
    s = s.slice(num[0].length).trim();
    // « 1 1/2 »
    const frac = s.match(/^(\d+)\s*\/\s*(\d+)/);
    if (frac) {
      qty += Number(frac[1]) / Number(frac[2]);
      s = s.slice(frac[0].length).trim();
    }
    // « 2 à 3 », « 2-3 » : la première valeur.
    s = s.replace(/^(?:à|-|–)\s*\d+(?:[.,]\d+)?\s*/, '');
  } else {
    const word = s.match(/^(un|une|deux|trois|quatre|cinq|six)\s+/i);
    if (word) {
      qty = WORDS[word[1].toLowerCase()];
      s = s.slice(word[0].length);
    }
  }
  s = s.replace(/^(petites?|grosses?|gros|belles?|beaux?|bonnes?)\s+/i, '');
  let measure: Measure = 'pc';
  let factor = 1;
  let container: string | null = null;
  let counted: string | null = null;
  for (const [re, m, f, isContainer] of UNITS) {
    const u = s.match(re);
    if (u) {
      measure = m;
      factor = f;
      if (isContainer) container = u[1].toLowerCase().replace(/s$/, '');
      s = s.slice(u[0].length).trim();
      break;
    }
  }
  const count = s.match(COUNT);
  if (count) {
    counted = count[1].toLowerCase().replace(/\(s\)$/, '').replace(/[sx]$/, '');
    s = s.slice(count[0].length);
  }
  const name = s
    .replace(/^(de la |de l’|d’|de |du |des )/i, '')
    .replace(/\((s|x|es)\)/gi, '$1')
    .replace(/\(.*?\)/g, '')
    .split(/,| pour | coupée?s? | émincée?s? /)[0]
    .replace(/\s+/g, ' ')
    .trim();
  if (!name || SKIP.test(name)) return null;
  return { qty: (qty ?? 1) * factor, measure, container, counted, name: name.charAt(0).toUpperCase() + name.slice(1) };
}

const STOP = new Set(['de', 'd', 'du', 'des', 'la', 'le', 'les', 'l', 'a', 'au', 'aux', 'en', 'et', 'frais', 'fraiche', 'fraiches', 'surgele', 'surgeles', 'boite', 'gros', 'grosse', 'petit', 'petite', 'moyen', 'moyenne', 'bien', 'mur', 'mure', 'mures', 'murs', 'tete']);

// Mots d'un nom, comparables : minuscules, sans accents ni ponctuation, au singulier, sans mots vides.
export function tokens(name: string): string[] {
  return name
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\(.*?\)/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .filter((w) => w && !STOP.has(w))
    .map((w) => (w.length > 3 && /[sx]$/.test(w) ? w.slice(0, -1) : w));
}

// Autres noms courants d'ingrédients du catalogue, tels qu'on les trouve sur les sites.
const ALIASES: Record<IngredientId, string[]> = {
  riz: ['riz', 'riz long', 'riz blanc'],
  huile: ['huile', 'huile vegetale', 'huile neutre', 'huile de colza'],
  tomate: ['tomates pelees', 'pulpe de tomate', 'puree de tomate', 'passata', 'coulis de tomate', 'chair de tomate', 'tomates en conserve', 'sauce tomate'],
  emmental: ['gruyere rape', 'fromage rape', 'emmental'],
  pates: ['pates', 'penne', 'spaghetti', 'tagliatelle', 'fusilli', 'macaroni', 'coquillette'],
  boeuf: ['viande hachee', 'boeuf hache', 'steak hache'],
  poulet: ['blanc de poulet', 'filet de poulet', 'escalope de poulet', 'poulet'],
  lasagne: ['lasagne', 'feuilles de lasagne', 'pates a lasagne'],
  oeuf: ['oeuf', 'oeufs'],
  cube: ['bouillon', 'cube de bouillon', 'bouillon cube', 'maggi'],
  concentre: ['concentre de tomate', 'double concentre de tomate'],
  huilerouge: ['huile de palme', 'huile rouge'],
};

// Mots qui empêchent un rapprochement trop large : « huile d’olive » n'est pas l'huile de tournesol du catalogue.
const EXCLUDE: Record<IngredientId, string[]> = {
  huile: ['olive', 'sesame', 'arachide', 'palme', 'rouge', 'noix'],
  piment: ['poudre', 'espelette', 'moulu', 'seche'],
  tomfraiche: ['puree', 'pulpe', 'concentre', 'chair', 'sechee', 'cerise', 'pelee'],
};

// L'ingrédient du catalogue qui correspond à un nom, ou null. On garde celui dont le nom a le plus de mots tous présents
// (« lait de coco » plutôt que « lait »).
export function matchIngredient(name: string, catalog: Record<IngredientId, Ingredient>): IngredientId | null {
  const words = new Set(tokens(name));
  let best: { id: IngredientId; size: number } | null = null;
  for (const [id, ing] of Object.entries(catalog)) {
    if (EXCLUDE[id]?.some((w) => words.has(w))) continue;
    const names = [ing.name, ing.recipeName ?? '', ...(ALIASES[id] ?? [])].filter(Boolean);
    for (const n of names) {
      const t = tokens(n);
      if (t.length && t.every((w) => words.has(w)) && (!best || t.length > best.size)) best = { id, size: t.length };
    }
  }
  return best?.id ?? null;
}

const FRAIS = /\b(lait|beurre|creme|fromage|oeuf|yaourt|viande|boeuf|porc|poulet|dinde|jambon|lardon|poisson|saumon|cabillaud|crevette|mozzarella|parmesan|emmental|feta|chevre|reblochon|ricotta|mascarpone|chorizo|saucisse|thon frais)/;
const FRUITS = /\b(oignon|ail|echalote|carotte|tomate|courgette|aubergine|poivron|pomme|citron|salade|epinard|champignon|celeri|poireau|patate|persil|coriandre|basilic|menthe|ciboulette|gingembre|banane|orange|fraise|concombre|brocoli|chou|haricot vert|avocat|mangue|thym|laurier|romarin|piment|potiron|courge|navet|betterave|radis|gombo|plantain)/;
const BOULANGERIE = /\b(pain|baguette|tortilla|brioche|wrap|pita)/;

export function guessAisle(name: string): Aisle {
  const n = tokens(name).join(' ');
  if (BOULANGERIE.test(n)) return 'boulangerie';
  if (FRAIS.test(n)) return 'frais';
  if (FRUITS.test(n)) return 'fruits';
  return 'epicerie';
}

// Taille de conditionnement plausible pour un nouvel ingrédient : 250 g, 500 g, 1 kg…
const packFor = (qty: number) => [100, 250, 500, 1000].find((p) => qty <= p) ?? Math.ceil(qty / 500) * 500;

// Quantité dans l'unité d'un ingrédient du catalogue.
function qtyFor(line: ParsedLine, ing: Ingredient): number {
  if (ing.unit === 'pc') {
    if (line.measure === 'pc') return line.qty;
    if (line.measure === 'g' || line.measure === 'ml') return Math.max(1, Math.ceil(line.qty / 150));
    return 1;
  }
  // « 1 paquet de lasagnes », « 2 boîtes de pois chiches » : des conditionnements. « 9 feuilles de lasagnes » : un seul.
  if (line.measure === 'pc') return line.container ? line.qty * ing.pack : ing.pack;
  return line.qty; // g, ml, cuillères et pincées déjà converties (15, 5, 1)
}

const slug = (name: string) => tokens(name).join('-').slice(0, 40) || 'ingredient';

export function toDraft(imported: ImportedRecipe, catalog: Record<IngredientId, Ingredient>, now = Date.now()): RecipeDraft {
  const ingredients: RecipeIngredient[] = [];
  const drafts: Record<IngredientId, Ingredient> = {};
  const skipped: string[] = [];
  // Un ingrédient cité deux fois (« 1 oignon », puis « 1 oignon pour la sauce ») n'a qu'une ligne.
  const add = (id: IngredientId, qty: number) => {
    const same = ingredients.find((i) => i.id === id);
    if (same) same.qty = +(same.qty + qty).toFixed(2);
    else ingredients.push({ id, qty: +qty.toFixed(2) });
  };
  for (const raw of imported.ingredients) {
    const line = parseIngredientLine(raw);
    if (!line) {
      skipped.push(cleanText(raw));
      continue;
    }
    const known = matchIngredient(line.name, catalog);
    if (known) {
      add(known, qtyFor(line, catalog[known]));
      continue;
    }
    const unit: Unit = line.measure === 'ml' ? 'ml' : line.measure === 'pc' ? 'pc' : 'g';
    const id = `perso-${slug(line.name)}-${now.toString(36)}`;
    const unitWord = line.container ?? line.counted;
    const name = unitWord ? `${line.name} (${unitWord})` : line.name;
    drafts[id] = drafts[id] ?? { name, aisle: guessAisle(line.name), unit, pack: unit === 'pc' ? 1 : packFor(line.qty), price: {} };
    add(id, line.qty);
  }
  const time = parseDuration(imported.totalTime) ?? ((parseDuration(imported.prepTime) ?? 0) + (parseDuration(imported.cookTime) ?? 0) || null);
  return {
    name: cleanText(imported.name).replace(/\s*:\s*la meilleure recette$/i, ''),
    time,
    servings: parseYield(imported.recipeYield),
    steps: imported.steps.map(cleanText).filter(Boolean),
    ...(imported.image?.startsWith('https://') ? { image: imported.image } : {}),
    sourceUrl: imported.url,
    ingredients,
    drafts,
    skipped,
  };
}
