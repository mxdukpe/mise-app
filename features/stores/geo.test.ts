import { describe, expect, it } from '@jest/globals';
import { brandOf, distanceMeters, hoursOn, mapPosition, openText, roundPoint, storesFromOverpass } from './geo';

const CERGY = { latitude: 49.0364, longitude: 2.0761 };
const tuesday = (h: number, m = 0) => new Date(2026, 11, 1, h, m); // mardi 1er décembre 2026

describe('distances et carte', () => {
  it('mesure une distance', () => {
    expect(distanceMeters(CERGY, { latitude: 49.0454, longitude: 2.0761 })).toBeGreaterThan(990);
    expect(distanceMeters(CERGY, { latitude: 49.0454, longitude: 2.0761 })).toBeLessThan(1010);
  });
  it('arrondit la position à 3 décimales', () => {
    expect(roundPoint({ latitude: 49.036447, longitude: 2.076149 })).toEqual({ latitude: 49.036, longitude: 2.076 });
  });
  it('place le centre au milieu et un point au nord plus haut', () => {
    expect(mapPosition(CERGY, CERGY)).toEqual({ x: 50, y: 50 });
    expect(mapPosition(CERGY, { latitude: 49.05, longitude: 2.0761 }).y).toBeLessThan(50);
  });
});

describe('enseignes', () => {
  it('reconnaît Aldi, Auchan, Lidl et Carrefour, garde les autres', () => {
    expect(brandOf({ brand: 'ALDI' })).toBe('aldi');
    expect(brandOf({ name: 'Auchan Supermarché' })).toBe('auchan');
    expect(brandOf({ brand: 'Carrefour Market' })).toBe('carrefour');
    expect(brandOf({ name: 'Lidl' })).toBe('lidl');
    expect(brandOf({ brand: 'Intermarché Super' })).toBe('intermarche-super');
  });
});

describe('horaires OpenStreetMap', () => {
  const H = 'Mo-Sa 08:30-20:00; Su 09:00-12:30';
  it('lit les jours et les heures', () => {
    expect(hoursOn(H, 2)).toEqual([[510, 1200]]);
    expect(hoursOn(H, 0)).toEqual([[540, 750]]);
    expect(hoursOn('Mo-Fr 08:00-20:00; Sa,Su off', 6)).toEqual([]);
  });
  it('dit si c’est ouvert', () => {
    expect(openText(H, tuesday(10))).toBe('Ouvert · ferme à 20 h');
    expect(openText(H, tuesday(7, 15))).toBe('Fermé · ouvre à 8 h 30');
    expect(openText(H, tuesday(21))).toBe('Fermé aujourd’hui');
    expect(openText('24/7', tuesday(3))).toBe('Ouvert 24 h/24');
  });
  it('ne devine pas des horaires illisibles', () => {
    expect(openText(undefined, tuesday(10))).toBe('Horaires non renseignés');
    expect(openText('sunrise-sunset', tuesday(10))).toBe('Horaires non renseignés');
  });
});

describe('réponse d’Overpass', () => {
  it('garde les magasins à moins de 4 km, triés par distance', () => {
    const json = {
      elements: [
        { id: 1, type: 'node', lat: 49.05, lon: 2.0761, tags: { name: 'Auchan', 'addr:housenumber': '5', 'addr:street': 'bd du Parc', opening_hours: 'Mo-Sa 08:30-21:00' } },
        { id: 2, type: 'way', center: { lat: 49.0400, lon: 2.0761 }, tags: { brand: 'Aldi', name: 'Aldi' } },
        { id: 3, type: 'node', lat: 49.2, lon: 2.0761, tags: { name: 'Trop loin' } },
      ],
    };
    const stores = storesFromOverpass(json, CERGY, tuesday(10));
    expect(stores.map((s) => s.name)).toEqual(['Aldi', 'Auchan']);
    expect(stores[1]).toMatchObject({ id: 'node/1', brand: 'auchan', address: '5 bd du Parc', open: 'Ouvert · ferme à 21 h' });
    expect(stores[0].address).toBe('Adresse non renseignée');
  });
});
