import { describe, expect, it } from '@jest/globals';
import { INGREDIENTS } from '../../data/demo';
import { euro } from '../format';
import { NO_OVERRIDES, PriceOverrides, keptPrices, overrideScope, packPrice, withLinePrice, withoutOverride } from './prices';

const prices = (overrides: PriceOverrides = NO_OVERRIDES) => ({ ingredients: INGREDIENTS, overrides });

describe('prix corrigés en magasin', () => {
  it('utilise le prix de base tant que rien n’est corrigé', () => {
    expect(packPrice(prices(), 'poischiche', 'aldi')).toBe(0.59);
    expect(overrideScope(NO_OVERRIDES, 'poischiche', 'aldi')).toBeUndefined();
  });

  it('corrige un prix de l’épicerie africaine une seule fois, quelle que soit l’enseigne de la liste', () => {
    const o = withLinePrice(NO_OVERRIDES, 'gari', 'afrique', 2.5, 1, 'kept');
    expect(packPrice(prices(o), 'gari', 'aldi')).toBe(2.5);
    expect(packPrice(prices(o), 'gari', 'auchan')).toBe(2.5);
    expect(keptPrices(o)).toEqual([{ store: 'afrique', id: 'gari', price: 2.5 }]);
  });

  it('enregistre le prix de la ligne par conditionnement, pour un seul magasin', () => {
    // 1,30 € vus en rayon pour 2 boîtes de pois chiches → 0,65 € la boîte.
    const o = withLinePrice(NO_OVERRIDES, 'poischiche', 'aldi', 1.3, 2, 'kept');
    expect(packPrice(prices(o), 'poischiche', 'aldi')).toBe(0.65);
    expect(packPrice(prices(o), 'poischiche', 'auchan')).toBe(0.65); // prix de base Auchan, inchangé
    expect(overrideScope(o, 'poischiche', 'aldi')).toBe('kept');
    expect(overrideScope(o, 'poischiche', 'auchan')).toBeUndefined();
  });

  it('garde le prix de la ligne saisi, même s’il ne se divise pas au centime près', () => {
    // 1,99 € pour 2 courgettes : la ligne doit afficher 1,99 €, pas 2 × 1,00 €.
    const o = withLinePrice(NO_OVERRIDES, 'courgette', 'auchan', 1.99, 2, 'kept');
    expect(euro(2 * packPrice(prices(o), 'courgette', 'auchan'))).toBe(euro(1.99));
  });

  it('distingue un prix gardé d’un prix valable pour cette liste seulement', () => {
    const o = withLinePrice(NO_OVERRIDES, 'riz', 'aldi', 2.2, 1, 'list');
    expect(overrideScope(o, 'riz', 'aldi')).toBe('list');
    expect(keptPrices(o)).toEqual([]);
    // Une nouvelle correction remplace l'ancienne, même d'une autre portée.
    const kept = withLinePrice(o, 'riz', 'aldi', 2.1, 1, 'kept');
    expect(overrideScope(kept, 'riz', 'aldi')).toBe('kept');
    expect(packPrice(prices(kept), 'riz', 'aldi')).toBe(2.1);
    expect(keptPrices(kept)).toEqual([{ store: 'aldi', id: 'riz', price: 2.1 }]);
  });

  it('fait passer le prix de cette liste avant le prix gardé, comme le prototype', () => {
    const o: PriceOverrides = { kept: { 'aldi:riz': 2.1 }, list: { 'aldi:riz': 1.5 } };
    expect(packPrice(prices(o), 'riz', 'aldi')).toBe(1.5);
  });

  it('revient au prix d’origine', () => {
    const o = withLinePrice(NO_OVERRIDES, 'riz', 'aldi', 2.5, 1, 'kept');
    expect(packPrice(prices(withoutOverride(o, 'riz', 'aldi')), 'riz', 'aldi')).toBe(1.99);
  });
});
