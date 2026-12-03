import { NEAR_STORES } from '../data/demo';
import { NearStore } from '../data/model';
import { Point, SEARCH_RADIUS, roundPoint, storesFromOverpass } from '../features/stores/geo';

// Supermarchés autour d'un point : OpenStreetMap par l'API Overpass (gratuite, sans clé). La position est arrondie
// à environ 100 m avant d'être envoyée. Les écrans ne connaissent que cette interface.
export type StoresService = {
  nearby(center: Point): Promise<NearStore[]>; // triés du plus proche au plus loin
};

const OVERPASS = 'https://overpass-api.de/api/interpreter';
const TIMEOUT = 15_000;

export const overpassStores: StoresService = {
  nearby: async (center) => {
    const { latitude, longitude } = roundPoint(center);
    const query = `[out:json][timeout:15];nwr["shop"="supermarket"](around:${SEARCH_RADIUS},${latitude},${longitude});out center tags;`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT);
    try {
      const res = await fetch(OVERPASS, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `data=${encodeURIComponent(query)}`,
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`Overpass ${res.status}`);
      return storesFromOverpass(await res.json(), { latitude, longitude }, new Date());
    } finally {
      clearTimeout(timer);
    }
  },
};

// Magasins d'exemple du prototype (tests, démo sans réseau).
export const demoStores: StoresService = {
  nearby: async () => [...NEAR_STORES].sort((a, b) => a.distance - b.distance),
};

export const storesService: StoresService = overpassStores;
