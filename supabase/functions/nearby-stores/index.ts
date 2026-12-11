// Supermarchés autour d'un point, pour l'écran Magasins proches. Réservé aux comptes connectés. Dans l'ordre :
// 1. la table osm_store (supermarchés de toute la France, DOM compris, importés d'OpenStreetMap) : instantané et fiable ;
// 2. le cache des recherches en direct (7 jours par zone d'environ 1 km) ;
// 3. Overpass en direct, puis Nominatim : hors de la zone importée seulement. Les serveurs publics d'OpenStreetMap
//    bloquent souvent les serveurs cloud, d'où l'import.
import { createClient } from 'jsr:@supabase/supabase-js@2';

// Testé depuis Supabase le 2026-12-04 : overpass-api.de répond 406 et Nominatim 403 aux serveurs cloud (adresses
// bloquées) ; overpass.private.coffee répond vite, mais renvoie souvent une erreur interne. Dernier recours seulement.
const SERVERS = ['https://overpass.private.coffee/api/interpreter', 'https://overpass-api.de/api/interpreter'];
const USER_AGENT = 'Mise/1.0 (student meal-planning app; https://github.com/mxdukpe/mise-app)';
const RADIUS = 5000; // un peu plus que les 4 km de l'app : la zone est centrée sur un point arrondi
const MAX_AGE_MS = 7 * 24 * 3600 * 1000;
// Demi-côté du carré cherché dans osm_store, en degrés : 5 km en latitude, et en longitude autour de 49° N.
const DLAT = 0.045;
const DLON = 0.07;

// Appel depuis un navigateur (version web de l'app) : le navigateur demande d'abord l'autorisation (requête OPTIONS),
// il faut lui répondre avec ces en-têtes. L'origine reste ouverte : l'accès se joue sur le jeton de session, pas sur un cookie.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

type Element = { id: number; type: string; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> };

async function overpass(lat: number, lon: number): Promise<Element[]> {
  const query = `[out:json][timeout:45];nwr["shop"="supermarket"](around:${RADIUS},${lat},${lon});out center tags;`;
  const errors: string[] = [];
  for (const server of SERVERS) {
    try {
      const res = await fetch(`${server}?data=${encodeURIComponent(query)}`, {
        headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(18_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json().catch(() => {
        throw new Error('réponse illisible');
      });
      // On ne garde que ce dont l'app se sert.
      return (data.elements ?? []).map((e: Element) => ({
        id: e.id,
        type: e.type,
        lat: e.lat ?? e.center?.lat,
        lon: e.lon ?? e.center?.lon,
        tags: Object.fromEntries(
          Object.entries(e.tags ?? {}).filter(([k]) => ['name', 'brand', 'opening_hours', 'addr:housenumber', 'addr:street', 'addr:city'].includes(k)),
        ),
      }));
    } catch (e) {
      errors.push(`${new URL(server).host} : ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  // Overpass en panne : Nominatim, limité à 40 résultats, suffit pour un quartier (s'il accepte les serveurs cloud).
  try {
    return await nominatim(lat, lon);
  } catch (e) {
    errors.push(`nominatim : ${e instanceof Error ? e.message : String(e)}`);
  }
  throw new Error(errors.join(' · '));
}

type Place = {
  osm_id: number;
  osm_type: string;
  lat: string;
  lon: string;
  category?: string;
  type?: string;
  name?: string;
  address?: Record<string, string>;
  extratags?: Record<string, string>;
};

async function nominatim(lat: number, lon: number): Promise<Element[]> {
  const d = 0.05; // environ 5 km autour du point
  const params = new URLSearchParams({
    q: 'supermarket',
    format: 'jsonv2',
    viewbox: `${lon - d},${lat + d},${lon + d},${lat - d}`,
    bounded: '1',
    limit: '40',
    addressdetails: '1',
    extratags: '1',
  });
  const res = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
    headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const places: Place[] = await res.json();
  return places
    .filter((p) => p.category === 'shop' && p.type === 'supermarket')
    .map((p) => {
      const tags: Record<string, string> = {};
      const set = (k: string, v?: string) => v && (tags[k] = v);
      set('name', p.name || p.extratags?.brand);
      set('brand', p.extratags?.brand);
      set('opening_hours', p.extratags?.opening_hours);
      set('addr:housenumber', p.address?.house_number);
      set('addr:street', p.address?.road);
      set('addr:city', p.address?.city ?? p.address?.town ?? p.address?.village);
      return { id: p.osm_id, type: p.osm_type, lat: Number(p.lat), lon: Number(p.lon), tags };
    });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Méthode non autorisée' }, 405);
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: user } = await admin.auth.getUser(token);
  if (!user?.user) return json({ error: 'Non connecté' }, 401);

  const { latitude, longitude } = await req.json().catch(() => ({}));
  if (typeof latitude !== 'number' || typeof longitude !== 'number' || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
    return json({ error: 'Position invalide' }, 400);
  }
  const lat = Math.round(latitude * 100) / 100;
  const lon = Math.round(longitude * 100) / 100;
  const area = `${lat.toFixed(2)},${lon.toFixed(2)}`;

  // 1. Supermarchés importés : même forme que la réponse d'Overpass, l'app n'y voit pas de différence.
  const { data: imported, error: importError } = await admin
    .from('osm_store')
    .select('id, lat, lon, tags')
    .gte('lat', latitude - DLAT)
    .lte('lat', latitude + DLAT)
    .gte('lon', longitude - DLON)
    .lte('lon', longitude + DLON)
    .limit(300);
  if (!importError && imported?.length) {
    const elements = imported.map((s) => {
      const [type, id] = s.id.split('/');
      return { id: Number(id), type, lat: s.lat, lon: s.lon, tags: s.tags };
    });
    return json({ elements, cached: true, source: 'import' });
  }

  const { data: cached } = await admin.from('store_cache').select('elements, fetched_at').eq('area', area).maybeSingle();
  const fresh = cached && Date.now() - new Date(cached.fetched_at).getTime() < MAX_AGE_MS;
  if (fresh) return json({ elements: cached.elements, cached: true });

  try {
    const elements = await overpass(lat, lon);
    // Un résultat vide n'est pas gardé : ce peut être une panne silencieuse, on réessaiera.
    if (elements.length) await admin.from('store_cache').upsert({ area, elements, fetched_at: new Date().toISOString() });
    return json({ elements, cached: false });
  } catch (e) {
    // Overpass en panne : un vieux résultat vaut mieux que rien.
    if (cached) return json({ elements: cached.elements, cached: true, stale: true });
    return json({ error: e instanceof Error ? e.message : String(e) }, 502);
  }
});
