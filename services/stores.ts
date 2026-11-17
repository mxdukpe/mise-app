import { NEAR_STORES } from '../data/demo';
import { NearStore } from '../data/model';

// Supermarchés autour de l'utilisatrice. Aujourd'hui : les magasins d'exemple du prototype, sans localisation.
// Plus tard : OpenStreetMap (API Overpass) autour de la position, sans changer les écrans.
export type StoresService = {
  nearby(): Promise<NearStore[]>; // triés du plus proche au plus loin
};

export const demoStores: StoresService = {
  nearby: async () => [...NEAR_STORES].sort((a, b) => a.distance - b.distance),
};

export const storesService: StoresService = demoStores;
