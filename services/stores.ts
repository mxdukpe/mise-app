import { NEAR_STORES } from '../data/demo';
import { NearStore } from '../data/model';
import { Point, SEARCH_RADIUS, roundPoint, storesFromOverpass } from '../features/stores/geo';

// Supermarchés autour d'un point : OpenStreetMap par l'API Overpass (gratuite, sans clé). La position est arrondie
// à environ 100 m avant d'être envoyée. Les écrans ne connaissent que cette interface.
export type StoresService = {
  nearby(center: Point): Promise<NearStore[]>; // triés du plus proche au plus loin
};

// Serveurs Overpass publics, essayés dans l'ordre : le principal est souvent saturé (429, 504).
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
const TIMEOUT = 15_000;

// Requête GET simple, sans AbortController : sur iOS, le fetch d'Expo annulait les requêtes Overpass
// (« Fetch request has been canceled »). Le délai est géré à part : on arrête d'attendre, sans couper la requête.
async function ask(url: string, query: string) {
  const host = new URL(url).host;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${host} : délai dépassé`)), TIMEOUT);
  });
  try {
    const request = (async () => {
      const res = await fetch(`${url}?data=${encodeURIComponent(query)}`, { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(`${host} : HTTP ${res.status}`);
      return res.json();
    })();
    return await Promise.race([request, timeout]);
  } catch (e) {
    throw new Error(e instanceof Error && e.message.startsWith(host) ? e.message : `${host} : ${e instanceof Error ? e.message : String(e)}`);
  } finally {
    clearTimeout(timer);
  }
}

export const overpassStores: StoresService = {
  nearby: async (center) => {
    const { latitude, longitude } = roundPoint(center);
    const query = `[out:json][timeout:15];nwr["shop"="supermarket"](around:${SEARCH_RADIUS},${latitude},${longitude});out center tags;`;
    const errors: string[] = [];
    for (const url of OVERPASS) {
      try {
        return storesFromOverpass(await ask(url, query), { latitude, longitude }, new Date());
      } catch (e) {
        errors.push(e instanceof Error ? e.message : String(e));
      }
    }
    throw new Error(errors.join(' · '));
  },
};

// Magasins d'exemple du prototype (tests, démo sans réseau).
export const demoStores: StoresService = {
  nearby: async () => [...NEAR_STORES].sort((a, b) => a.distance - b.distance),
};

export const storesService: StoresService = overpassStores;
