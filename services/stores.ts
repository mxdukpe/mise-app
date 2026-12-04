import { NEAR_STORES } from '../data/demo';
import { NearStore } from '../data/model';
import { Point, SEARCH_RADIUS, roundPoint, storesFromOverpass } from '../features/stores/geo';
import { supabase } from './supabase';

// Supermarchés autour d'un point : OpenStreetMap (API Overpass), en passant d'abord par l'Edge Function
// nearby-stores, qui garde les résultats 7 jours par zone (Overpass met parfois 40 s à répondre). Sans elle,
// Overpass en direct. La position est arrondie à environ 100 m avant d'être envoyée.
export type StoresService = {
  nearby(center: Point): Promise<NearStore[]>; // triés du plus proche au plus loin
};

// Serveurs Overpass publics, essayés dans l'ordre : le principal est souvent saturé (429, 504), et
// overpass.kumi.systems ne renvoie plus qu'une page HTML (vérifié le 2026-12-04).
const OVERPASS = ['https://overpass.private.coffee/api/interpreter', 'https://overpass-api.de/api/interpreter'];
const TIMEOUT = 45_000; // overpass-api.de a déjà mis 41 s à répondre
const FUNCTION_TIMEOUT = 60_000; // première recherche d'une zone : Overpass peut être lent
const USER_AGENT = 'Mise/1.0 (student meal-planning app; https://github.com/mxdukpe/mise-app)';

// XMLHttpRequest (réseau natif de React Native) plutôt que fetch : sur iOS, dans Expo Go, les requêtes fetch
// vers Overpass restaient sans réponse jusqu'au délai.
function ask(url: string, query: string): Promise<unknown> {
  const host = new URL(url).host;
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', `${url}?data=${encodeURIComponent(query)}`);
    xhr.setRequestHeader('Accept', 'application/json');
    // overpass-api.de refuse (HTTP 406) les requêtes sans User-Agent qui identifie l'app, comme le demande sa charte.
    xhr.setRequestHeader('User-Agent', USER_AGENT);
    xhr.timeout = TIMEOUT;
    xhr.onload = () => {
      if (xhr.status < 200 || xhr.status >= 300) return reject(new Error(`${host} : HTTP ${xhr.status}`));
      try {
        resolve(JSON.parse(xhr.responseText));
      } catch {
        reject(new Error(`${host} : réponse illisible`));
      }
    };
    xhr.ontimeout = () => reject(new Error(`${host} : délai dépassé`));
    xhr.onerror = () => reject(new Error(`${host} : réseau indisponible`));
    xhr.send();
  });
}

type Elements = Parameters<typeof storesFromOverpass>[0];

async function direct(center: Point): Promise<Elements> {
  const query = `[out:json][timeout:20];nwr["shop"="supermarket"](around:${SEARCH_RADIUS},${center.latitude},${center.longitude});out center tags;`;
  const errors: string[] = [];
  for (const url of OVERPASS) {
    try {
      return (await ask(url, query)) as Elements;
    } catch (e) {
      errors.push(e instanceof Error ? e.message : String(e));
    }
  }
  throw new Error(errors.join(' · '));
}

async function viaFunction(center: Point): Promise<Elements> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('nearby-stores : délai dépassé')), FUNCTION_TIMEOUT);
  });
  try {
    const call = supabase.functions.invoke('nearby-stores', { body: center }).then(async ({ data, error }) => {
      if (error) {
        // La fonction renvoie { error } avec le détail (quel service a échoué) : on le remonte.
        const body = await (error as { context?: Response }).context?.json?.().catch(() => null);
        throw new Error(`nearby-stores : ${body?.error ?? error.message}`);
      }
      return data as Elements;
    });
    return await Promise.race([call, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

export const overpassStores: StoresService = {
  nearby: async (center) => {
    const rounded = roundPoint(center);
    let elements: Elements;
    try {
      elements = await viaFunction(rounded);
    } catch (first) {
      try {
        elements = await direct(rounded);
      } catch (second) {
        throw new Error(`${first instanceof Error ? first.message : first} · ${second instanceof Error ? second.message : second}`);
      }
    }
    return storesFromOverpass(elements, rounded, new Date());
  },
};

// Magasins d'exemple du prototype (tests, démo sans réseau).
export const demoStores: StoresService = {
  nearby: async () => [...NEAR_STORES].sort((a, b) => a.distance - b.distance),
};

export const storesService: StoresService = overpassStores;
