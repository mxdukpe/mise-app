// Lire une recette sur un site (Marmiton, Cuisine AZ, 750g, blogs…) à partir de son lien, pour « Nouvelle recette ».
// Réservé aux comptes connectés. Dans l'ordre :
// 1. le bloc schema.org/Recipe en JSON-LD, que la plupart des sites de recettes mettent dans leurs pages pour Google ;
// 2. le même schéma écrit en microdonnées (attributs itemprop), sur les sites plus anciens ;
// 3. les extensions de blog les plus courantes (WP Recipe Maker, Tasty Recipes) ;
// 4. en dernier recours, la liste qui suit un titre « Ingrédients » et celle qui suit « Préparation » ou « Étapes ».
// La photo est recopiée dans le seau recipe-photos du compte : beaucoup de sites refusent qu'on affiche leurs
// images ailleurs. L'app transforme ensuite le tout en recette Mise (features/recipes/importParse.ts).
import { createClient } from 'jsr:@supabase/supabase-js@2';

const USER_AGENT = 'Mozilla/5.0 (compatible; Mise/1.0; student meal-planning app; https://github.com/mxdukpe/mise-app)';
const MAX_BYTES = 3_000_000;
const MAX_IMAGE_BYTES = 5_000_000;
const BUCKET = 'recipe-photos';
const MAX_REDIRECTS = 3;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

// Seulement des sites publics : pas d'adresse IP écrite en clair, pas de nom local (protège le réseau de Supabase).
function allowed(raw: string): URL | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return null;
  if (!host.includes('.') || host.endsWith('.local') || host.endsWith('.internal') || host === 'localhost') return null;
  if (/^\d+(\.\d+){3}$/.test(host) || host.includes(':') || host.startsWith('[')) return null;
  if (host.endsWith('supabase.co') || host.endsWith('supabase.in')) return null;
  return url;
}

// Page HTML, en suivant les redirections nous-mêmes pour vérifier chaque adresse.
async function page(start: URL): Promise<{ url: URL; html: string }> {
  let url = start;
  for (let i = 0; i <= MAX_REDIRECTS; i++) {
    const res = await fetch(url, {
      redirect: 'manual',
      headers: { 'User-Agent': USER_AGENT, Accept: 'text/html', 'Accept-Language': 'fr-FR,fr;q=0.9' },
      signal: AbortSignal.timeout(15_000),
    });
    if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
      const next = allowed(new URL(res.headers.get('location')!, url).toString());
      if (!next) throw new Error('redirection refusée');
      url = next;
      continue;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    if (Number(res.headers.get('content-length') ?? 0) > MAX_BYTES) throw new Error('page trop lourde');
    const html = await res.text();
    if (html.length > MAX_BYTES) throw new Error('page trop lourde');
    return { url, html };
  }
  throw new Error('trop de redirections');
}

type Node = Record<string, unknown>;

function findRecipe(node: unknown): Node | null {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) {
    for (const n of node) {
      const r = findRecipe(n);
      if (r) return r;
    }
    return null;
  }
  const o = node as Node;
  const t = o['@type'];
  if (t === 'Recipe' || (Array.isArray(t) && t.includes('Recipe'))) return o;
  return o['@graph'] ? findRecipe(o['@graph']) : null;
}

// Étapes : texte simple, liste de HowToStep, ou sections (HowToSection) qui contiennent des étapes.
function steps(x: unknown): string[] {
  if (!x) return [];
  if (typeof x === 'string') return x.split(/\n+/).map((s) => s.trim()).filter(Boolean);
  if (Array.isArray(x)) return x.flatMap(steps);
  const o = x as Node;
  if (o.itemListElement) return steps(o.itemListElement);
  return typeof o.text === 'string' ? [o.text] : [];
}

function image(x: unknown): string | undefined {
  const first = Array.isArray(x) ? x[0] : x;
  const url = typeof first === 'string' ? first : (first as Node | undefined)?.url;
  return typeof url === 'string' && url.startsWith('https://') && url.length <= 2048 ? url : undefined;
}

const text = (x: unknown, max: number) => (typeof x === 'string' ? clean(x).slice(0, max) : undefined);

// ——— Texte des pages HTML

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', laquo: '«', raquo: '»', deg: '°', frac12: '½', frac14: '¼', frac34: '¾', eacute: 'é', egrave: 'è', ecirc: 'ê', agrave: 'à', acirc: 'â', ccedil: 'ç', ocirc: 'ô', icirc: 'î', ucirc: 'û', ugrave: 'ù', oelig: 'œ', hellip: '…', ndash: '–', mdash: '—' };
function decode(s: string) {
  return s.replace(/&(#x?[0-9a-f]+|[a-z]+\d*);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}
// Texte lisible : balises retirées, entités décodées, espaces resserrés.
function clean(html: string) {
  return decode(html.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
}

// Contenu des éléments qui portent un attribut donné (itemprop="recipeIngredient", class="wprm-recipe-ingredient"…).
function byAttr(html: string, attr: string, value: RegExp): string[] {
  const out: string[] = [];
  const lower = html.toLowerCase();
  const re = new RegExp(`<(\\w+)[^>]*\\b${attr}=["'][^"']*?(?:${value.source})[^"']*["'][^>]*>`, 'gi');
  for (const m of html.matchAll(re)) {
    const tag = m[1].toLowerCase();
    const start = m.index! + m[0].length;
    // Élément vide avec content="…" (meta) : on prend l'attribut.
    const content = /\bcontent=["']([^"']*)["']/i.exec(m[0]);
    if (tag === 'meta' && content) {
      out.push(clean(content[1]));
      continue;
    }
    const end = lower.indexOf(`</${tag}>`, start);
    if (end > start) out.push(clean(html.slice(start, Math.min(end, start + 4000))));
  }
  return out.filter(Boolean);
}

// « é » tel quel, sans accent ou en entité HTML.
const E = '(?:é|e|É|E|&eacute;|&#233;|&#xe9;)';

// Éléments <li> de la première liste qui suit un titre correspondant.
function listAfterHeading(html: string, heading: RegExp): string[] {
  // Le titre ne déborde pas sur un autre bloc (paragraphe, liste…) : sinon « <b>farine</b> » dans une liste passerait pour un titre.
  const inside = '(?:(?!<\\/?(?:h[1-6]|p|ul|ol|li|div|section|body)\\b)[\\s\\S]){0,160}?';
  const re = new RegExp(`<(h[1-6]|strong|b|p)\\b[^>]*>${inside}(?:${heading.source})${inside}</\\1>`, 'gi');
  for (const m of html.matchAll(re)) {
    const after = html.slice(m.index! + m[0].length, m.index! + m[0].length + 20000);
    const list = /<(ul|ol)[^>]*>([\s\S]*?)<\/\1>/i.exec(after);
    if (!list || list.index > 3000) continue;
    const items = [...list[2].matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)].map((li) => clean(li[1])).filter(Boolean);
    if (items.length) return items;
  }
  return [];
}

const meta = (html: string, prop: string) => {
  const m = new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]+content=["']([^"']+)["']`, 'i').exec(html)
    ?? new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${prop}["']`, 'i').exec(html);
  return m ? decode(m[1]) : undefined;
};

type Found = { name?: string; recipeYield?: unknown; totalTime?: string; prepTime?: string; cookTime?: string; ingredients: string[]; steps: string[]; image?: string };

function fromJsonLd(html: string): Found | null {
  const blocks = [...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  for (const b of blocks) {
    let recipe: Node | null = null;
    try {
      recipe = findRecipe(JSON.parse(b.trim()));
    } catch {
      continue; // bloc illisible : on essaie le suivant
    }
    if (!recipe) continue;
    const ingredients = Array.isArray(recipe.recipeIngredient) ? (recipe.recipeIngredient as unknown[]).filter((i): i is string => typeof i === 'string').map(clean) : [];
    if (!ingredients.length) continue;
    return {
      name: text(recipe.name, 200),
      recipeYield: recipe.recipeYield,
      totalTime: text(recipe.totalTime, 40),
      prepTime: text(recipe.prepTime, 40),
      cookTime: text(recipe.cookTime, 40),
      ingredients,
      steps: steps(recipe.recipeInstructions).map(clean),
      image: image(recipe.image),
    };
  }
  return null;
}

function fromHtml(html: string): Found | null {
  const attempts: [string[], string[]][] = [
    // Microdonnées schema.org
    [byAttr(html, 'itemprop', /recipeIngredient|ingredients/), byAttr(html, 'itemprop', /recipeInstructions/)],
    // WP Recipe Maker, Tasty Recipes
    [byAttr(html, 'class', /wprm-recipe-ingredient(?![-\w])/), byAttr(html, 'class', /wprm-recipe-instruction-text/)],
    // Dernier recours (Tasty Recipes compris) : titres « Ingrédients » et « Préparation » / « Étapes » / « Instructions »
    [listAfterHeading(html, new RegExp(`ingr${E}dients?|ingredients`)), listAfterHeading(html, new RegExp(`pr${E}paration|${E}tapes|instructions|d${E}roul${E}|recette`))],
  ];
  for (const [ingredients, instructions] of attempts) {
    if (ingredients.length >= 2) {
      const title = meta(html, 'og:title') ?? clean(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? '');
      const yieldText = byAttr(html, 'itemprop', /recipeYield/)[0];
      return {
        name: title?.slice(0, 200) || undefined,
        recipeYield: yieldText,
        totalTime: byAttr(html, 'itemprop', /totalTime/)[0],
        prepTime: byAttr(html, 'itemprop', /prepTime/)[0],
        cookTime: byAttr(html, 'itemprop', /cookTime/)[0],
        ingredients,
        steps: instructions,
      };
    }
  }
  return null;
}

// Recopie la photo dans le dossier du compte (seau public recipe-photos) : l'app l'affiche ensuite partout, même quand
// le site d'origine refuse qu'on montre ses images ailleurs. En cas d'échec, l'adresse d'origine.
async function rehost(admin: ReturnType<typeof createClient>, userId: string, raw: string | undefined): Promise<string | undefined> {
  const first = raw ? allowed(raw) : null;
  if (!first) return undefined;
  let url = first;
  try {
    // Redirections vérifiées une à une, comme pour la page.
    let res = await fetch(url, { redirect: 'manual', headers: { 'User-Agent': USER_AGENT, Accept: 'image/*' }, signal: AbortSignal.timeout(15_000) });
    for (let i = 0; i < MAX_REDIRECTS && res.status >= 300 && res.status < 400 && res.headers.get('location'); i++) {
      const next = allowed(new URL(res.headers.get('location')!, url).toString());
      if (!next) return first.toString();
      url = next;
      res = await fetch(url, { redirect: 'manual', headers: { 'User-Agent': USER_AGENT, Accept: 'image/*' }, signal: AbortSignal.timeout(15_000) });
    }
    const type = (res.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
    const ext = ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as Record<string, string>)[type];
    if (!res.ok || !ext) return first.toString();
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.byteLength > MAX_IMAGE_BYTES) return first.toString();
    const path = `${userId}/import-${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const { error } = await admin.storage.from(BUCKET).upload(path, bytes, { contentType: type });
    if (error) return first.toString();
    return admin.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  } catch {
    return first.toString();
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: user } = await admin.auth.getUser(token);
  if (!user?.user) return json({ error: 'connexion requise' }, 401);

  const body = await req.json().catch(() => null);
  const url = allowed(String(body?.url ?? '').trim());
  if (!url) return json({ error: 'lien invalide' }, 400);

  let fetched: { url: URL; html: string };
  try {
    fetched = await page(url);
  } catch (e) {
    return json({ error: `site injoignable : ${e instanceof Error ? e.message : String(e)}` }, 502);
  }

  const found = fromJsonLd(fetched.html) ?? fromHtml(fetched.html);
  if (!found || !found.ingredients.length) return json({ error: 'pas de recette lisible sur cette page' }, 422);
  const photo = found.image ?? (meta(fetched.html, 'og:image')?.startsWith('https://') ? meta(fetched.html, 'og:image') : undefined);

  return json({
    url: fetched.url.toString(),
    name: found.name ?? 'Recette importée',
    recipeYield: found.recipeYield,
    totalTime: found.totalTime,
    prepTime: found.prepTime,
    cookTime: found.cookTime,
    ingredients: found.ingredients.slice(0, 60).map((i) => i.slice(0, 300)),
    steps: found.steps.slice(0, 40).map((s) => s.slice(0, 2000)),
    image: await rehost(admin, user.user.id, photo),
  });
});
