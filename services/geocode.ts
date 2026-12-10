import { Platform } from 'react-native';
import * as Location from 'expo-location';
import { Point } from '../features/stores/geo';

// Ville ou code postal → coordonnées. Sur le téléphone, le géocodeur du système d'abord ; sur le web, il n'existe pas
// (expo-location ne le fournit pas), d'où le service public de la Géoplateforme (IGN), qui couvre toute la France,
// sans clé et ouvert aux navigateurs. L'ancienne API Adresse (même format de réponse) sert de secours.
const SERVICES = ['https://data.geopf.fr/geocodage/search', 'https://api-adresse.data.gouv.fr/search/'];
const TIMEOUT = 10_000;

const timeoutSignal = () =>
  typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(TIMEOUT) : undefined;

type Feature = { geometry?: { coordinates?: [number, number] } };

export function pointFromGeoJson(data: unknown): Point | null {
  const feature = (data as { features?: Feature[] })?.features?.[0];
  const c = feature?.geometry?.coordinates;
  if (!c || typeof c[0] !== 'number' || typeof c[1] !== 'number') return null;
  return { latitude: c[1], longitude: c[0] };
}

// Un code postal seul (« 95000 ») ou un nom de ville : on cherche une commune, puis n'importe quelle adresse.
export function geocodeUrls(query: string): string[] {
  const q = encodeURIComponent(query.trim());
  return SERVICES.flatMap((base) => [`${base}?q=${q}&type=municipality&limit=1`, `${base}?q=${q}&limit=1`]);
}

async function online(query: string, fetcher: typeof fetch): Promise<Point | null> {
  let lastError: unknown = null;
  for (const url of geocodeUrls(query)) {
    try {
      const res = await fetcher(url, { headers: { Accept: 'application/json' }, signal: timeoutSignal() });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const point = pointFromGeoJson(await res.json());
      if (point) return point;
    } catch (e) {
      lastError = e;
    }
  }
  if (lastError) throw lastError instanceof Error ? lastError : new Error(String(lastError));
  return null;
}

// null : rien trouvé. Lève une erreur si aucun service n'a répondu (réseau).
export async function geocodeCity(query: string, fetcher: typeof fetch = fetch): Promise<Point | null> {
  if (Platform.OS !== 'web') {
    try {
      const [place] = await Location.geocodeAsync(query);
      if (place) return { latitude: place.latitude, longitude: place.longitude };
    } catch {
      // Géocodeur du système indisponible (Android sans services Google) : le service en ligne prend le relais.
    }
  }
  return online(query, fetcher);
}
