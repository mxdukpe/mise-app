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
// La charte d'utilisation d'Overpass demande un User-Agent qui identifie l'app.
const HEADERS = { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json', 'User-Agent': 'Mise/1.0 (app etudiante de planification de repas)' };

async function ask(url: string, body: string) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  try {
    const res = await fetch(url, { method: 'POST', headers: HEADERS, body, signal: controller.signal });
    if (!res.ok) throw new Error(`${new URL(url).host} : HTTP ${res.status}`);
    return await res.json();
  } catch (e) {
    throw new Error(e instanceof Error && e.name === 'AbortError' ? `${new URL(url).host} : délai dépassé` : e instanceof Error ? e.message : String(e));
  } finally {
    clearTimeout(timer);
  }
}

export const overpassStores: StoresService = {
  nearby: async (center) => {
    const { latitude, longitude } = roundPoint(center);
    const query = `[out:json][timeout:15];nwr["shop"="supermarket"](around:${SEARCH_RADIUS},${latitude},${longitude});out center tags;`;
    const body = `data=${encodeURIComponent(query)}`;
    const errors: string[] = [];
    for (const url of OVERPASS) {
      try {
        return storesFromOverpass(await ask(url, body), { latitude, longitude }, new Date());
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
