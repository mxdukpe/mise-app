// Supermarchés autour d'un point, pour l'écran Magasins proches. Interroge Overpass (OpenStreetMap) en se présentant
// comme le demande sa charte ; s'il est en panne, Nominatim (le moteur de recherche d'OpenStreetMap, autre service).
// Le résultat est gardé 7 jours par zone d'environ 1 km : une zone déjà cherchée répond tout de suite, même quand
// OpenStreetMap est saturé. Réservé aux comptes connectés.
import { createClient } from 'jsr:@supabase/supabase-js@2';

const SERVERS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
const USER_AGENT = 'Mise/1.0 (student meal-planning app; https://github.com/mxdukpe/mise-app)';
const RADIUS = 5000; // un peu plus que les 4 km de l'app : la zone est centrée sur un point arrondi
const MAX_AGE_MS = 7 * 24 * 3600 * 1000;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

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
      const data = await res.json();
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
  // Overpass en panne (ça arrive la nuit) : Nominatim, limité à 40 résultats, suffit pour un quartier.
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
