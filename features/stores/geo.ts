import { NearStore } from '../../data/model';

// Magasins proches : distances, place sur la carte illustrée, lecture d'OpenStreetMap. Fonctions pures, testées.

export type Point = { latitude: number; longitude: number };

export const SEARCH_RADIUS = 4000; // mètres, comme le prototype (« à moins de 4 km »)

const toRad = (d: number) => (d * Math.PI) / 180;

// Distance à vol d'oiseau, en mètres (formule de haversine).
export function distanceMeters(a: Point, b: Point) {
  const R = 6371000;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}

// La position envoyée à OpenStreetMap est arrondie à 3 décimales (environ 100 m) : la position exacte ne quitte
// pas le téléphone.
export const roundPoint = (p: Point): Point => ({ latitude: Math.round(p.latitude * 1000) / 1000, longitude: Math.round(p.longitude * 1000) / 1000 });

// Place sur la carte illustrée, en % : le centre est la recherche, le bord est à 4 km.
export function mapPosition(center: Point, p: Point) {
  const dx = (p.longitude - center.longitude) * Math.cos(toRad(center.latitude)) * 111320;
  const dy = (p.latitude - center.latitude) * 110540;
  const clamp = (v: number) => Math.min(94, Math.max(6, v));
  return { x: clamp(50 + (dx / SEARCH_RADIUS) * 44), y: clamp(50 - (dy / SEARCH_RADIUS) * 44) };
}

const plain = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Enseigne : Aldi, Auchan, Lidl et Carrefour (Market, City, Express…) ont des prix dans Mise ; les autres gardent leur nom.
export function brandOf(tags: Record<string, string | undefined>) {
  const label = plain(tags.brand ?? tags.name ?? '');
  if (label.includes('aldi')) return 'aldi';
  if (label.includes('auchan')) return 'auchan';
  if (label.includes('lidl')) return 'lidl';
  if (label.includes('carrefour')) return 'carrefour';
  return label.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'supermarche';
}

// ——— Horaires (opening_hours d'OpenStreetMap), cas courants : « Mo-Sa 08:30-20:00; Su 09:00-12:30 », « 24/7 ».

const DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
type Interval = [number, number]; // minutes depuis minuit

function daysOf(spec: string): number[] | null {
  const out: number[] = [];
  for (const part of spec.split(',')) {
    const [a, b] = part.split('-').map((d) => DAYS.indexOf(d.trim()));
    if (a < 0 || (b !== undefined && b < 0)) return null;
    if (b === undefined) out.push(a);
    else for (let d = a; ; d = (d + 1) % 7) {
      out.push(d);
      if (d === b) break;
    }
  }
  return out;
}

function intervalsOf(spec: string): Interval[] | null {
  if (spec.trim() === 'off' || spec.trim() === 'closed') return [];
  const out: Interval[] = [];
  for (const part of spec.split(',')) {
    const m = part.trim().match(/^(\d{1,2}):(\d{2})-(\d{1,2}):(\d{2})$/);
    if (!m) return null;
    out.push([+m[1] * 60 + +m[2], +m[3] * 60 + +m[4]]);
  }
  return out;
}

// Intervalles d'ouverture d'un jour (0 = dimanche), ou null si les horaires ne sont pas lisibles.
export function hoursOn(openingHours: string | undefined, day: number): Interval[] | null {
  if (!openingHours) return null;
  if (openingHours.trim() === '24/7') return [[0, 24 * 60]];
  let result: Interval[] | null = null;
  for (const rule of openingHours.split(';').map((r) => r.trim()).filter(Boolean)) {
    if (/\bPH\b|\bSH\b/.test(rule)) continue; // jours fériés, vacances : ignorés
    const m = rule.match(/^((?:Mo|Tu|We|Th|Fr|Sa|Su)[A-Za-z,\- ]*?)\s+(.+)$/);
    const days = m ? daysOf(m[1].replace(/\s/g, '')) : [0, 1, 2, 3, 4, 5, 6];
    const times = intervalsOf(m ? m[2] : rule);
    if (!days || !times) return null;
    if (days.includes(day)) result = times; // une règle plus loin remplace les précédentes
  }
  return result ?? [];
}

const hourText = (min: number) => {
  const h = Math.floor(min / 60) % 24;
  const m = min % 60;
  return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`;
};

// « Ouvert · ferme à 20 h », « Fermé · ouvre à 9 h », « Fermé aujourd'hui », ou « Horaires non renseignés ».
export function openText(openingHours: string | undefined, now: Date) {
  const today = hoursOn(openingHours, now.getDay());
  if (today === null) return 'Horaires non renseignés';
  if (openingHours?.trim() === '24/7') return 'Ouvert 24 h/24';
  const t = now.getHours() * 60 + now.getMinutes();
  const current = today.find(([a, b]) => t >= a && t < b);
  if (current) return `Ouvert · ferme à ${hourText(current[1])}`;
  const next = today.find(([a]) => a > t);
  if (next) return `Fermé · ouvre à ${hourText(next[0])}`;
  return 'Fermé aujourd’hui';
}

// ——— Réponse d'Overpass → magasins de l'app, triés du plus proche au plus loin.

type OverpassElement = { id: number; type: string; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string | undefined> };

export function storesFromOverpass(json: { elements?: OverpassElement[] }, center: Point, now: Date): NearStore[] {
  const out: NearStore[] = [];
  for (const e of json.elements ?? []) {
    const lat = e.lat ?? e.center?.lat;
    const lon = e.lon ?? e.center?.lon;
    if (lat === undefined || lon === undefined) continue;
    const tags = e.tags ?? {};
    const point = { latitude: lat, longitude: lon };
    const distance = distanceMeters(center, point);
    if (distance > SEARCH_RADIUS) continue;
    const street = [tags['addr:housenumber'], tags['addr:street']].filter(Boolean).join(' ');
    out.push({
      id: `${e.type}/${e.id}`,
      brand: brandOf(tags),
      name: tags.name ?? tags.brand ?? 'Supermarché',
      address: street || tags['addr:city'] || 'Adresse non renseignée',
      distance,
      open: openText(tags.opening_hours, now),
      ...mapPosition(center, point),
      latitude: lat,
      longitude: lon,
    });
  }
  return out.sort((a, b) => a.distance - b.distance);
}
