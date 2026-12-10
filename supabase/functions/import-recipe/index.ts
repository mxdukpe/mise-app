// Lire une recette sur un site (Marmiton, Cuisine AZ, 750g…) à partir de son lien, pour « Nouvelle recette ».
// Réservé aux comptes connectés. On lit le bloc schema.org/Recipe que ces sites mettent dans leurs pages pour Google :
// nom, portions, temps, ingrédients, étapes, photo. L'app les transforme ensuite en recette Mise
// (features/recipes/importParse.ts). Testé depuis Supabase le 2026-12-10 : Marmiton, Cuisine AZ et Demotivateur
// répondent et ont ce bloc.
import { createClient } from 'jsr:@supabase/supabase-js@2';

const USER_AGENT = 'Mozilla/5.0 (compatible; Mise/1.0; student meal-planning app; https://github.com/mxdukpe/mise-app)';
const MAX_BYTES = 3_000_000;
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

const text = (x: unknown, max: number) => (typeof x === 'string' ? x.slice(0, max) : undefined);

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

  const blocks = [...fetched.html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  let recipe: Node | null = null;
  for (const b of blocks) {
    try {
      recipe = findRecipe(JSON.parse(b.trim()));
    } catch {
      // bloc illisible : on essaie le suivant
    }
    if (recipe) break;
  }
  const ingredients = Array.isArray(recipe?.recipeIngredient) ? (recipe!.recipeIngredient as unknown[]).filter((i) => typeof i === 'string') : [];
  if (!recipe || !ingredients.length) return json({ error: 'pas de recette lisible sur cette page' }, 422);

  return json({
    url: fetched.url.toString(),
    name: text(recipe.name, 200) ?? 'Recette importée',
    recipeYield: recipe.recipeYield,
    totalTime: text(recipe.totalTime, 40),
    prepTime: text(recipe.prepTime, 40),
    cookTime: text(recipe.cookTime, 40),
    ingredients: (ingredients as string[]).slice(0, 60).map((i) => i.slice(0, 300)),
    steps: steps(recipe.recipeInstructions).slice(0, 40).map((s) => s.slice(0, 2000)),
    image: image(recipe.image),
  });
});
