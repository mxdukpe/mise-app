import { describe, expect, it } from '@jest/globals';
import { geocodeUrls, pointFromGeoJson } from './geocode';

describe('recherche d’une ville', () => {
  it('lit les coordonnées de la réponse GeoJSON (longitude, latitude)', () => {
    expect(pointFromGeoJson({ features: [{ geometry: { coordinates: [2.0761, 49.0364] } }] })).toEqual({ latitude: 49.0364, longitude: 2.0761 });
    expect(pointFromGeoJson({ features: [] })).toBeNull();
    expect(pointFromGeoJson(null)).toBeNull();
  });

  it('cherche une commune, puis n’importe quelle adresse, sur deux services', () => {
    const urls = geocodeUrls(' Cergy ');
    expect(urls).toHaveLength(4);
    expect(urls[0]).toBe('https://data.geopf.fr/geocodage/search?q=Cergy&type=municipality&limit=1');
  });
});
