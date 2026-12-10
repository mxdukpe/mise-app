import { describe, expect, it } from '@jest/globals';
import { decide } from './merge';
import { SYNC_TABLES, pkOf, remoteMatch, toLocal, toRemote } from './tables';

const T1 = '2026-12-01T10:00:00.000Z';
const T2 = '2026-12-01T11:00:00.000Z';
const table = (name: string) => SYNC_TABLES.find((t) => t.name === name)!;

describe('decide (la dernière modification gagne)', () => {
  it('écrit une ligne qui n’existe pas sur le téléphone', () => {
    expect(decide(null, { updatedAt: T1, deleted: false })).toBe('write');
  });
  it('remplace une ligne plus ancienne', () => {
    expect(decide({ updatedAt: T1, dirty: false }, { updatedAt: T2, deleted: false })).toBe('write');
  });
  it('garde une modification du téléphone plus récente', () => {
    expect(decide({ updatedAt: T2, dirty: true }, { updatedAt: T1, deleted: false })).toBe('keep');
  });
  it('ne réécrit pas une ligne identique déjà envoyée', () => {
    expect(decide({ updatedAt: T1, dirty: false }, { updatedAt: T1, deleted: false })).toBe('keep');
  });
  it('les données de démarrage (1970) laissent la place à celles du compte', () => {
    expect(decide({ updatedAt: '1970-01-01T00:00:00.000Z', dirty: true }, { updatedAt: '2026-12-01T16:59:46.139442+00:00', deleted: false })).toBe('write');
  });
  it('supprime sur le téléphone une ligne supprimée en ligne plus tard', () => {
    expect(decide({ updatedAt: T1, dirty: false }, { updatedAt: T2, deleted: true })).toBe('delete');
  });
  it('garde une ligne modifiée sur le téléphone après la suppression en ligne', () => {
    expect(decide({ updatedAt: T2, dirty: true }, { updatedAt: T1, deleted: true })).toBe('keep');
  });
  it('ne fait pas revenir une ligne supprimée sur le téléphone après sa dernière version en ligne', () => {
    expect(decide(null, { updatedAt: T1, deleted: false }, T2)).toBe('keep');
  });
});

describe('conversions téléphone ⇄ en ligne', () => {
  it('booléens et JSON aller-retour', () => {
    const meal = { week_start: '2026-11-30', day: 1, slot: 'soir', recipe_id: 'curry', prepared: 1, updated_at: T1 };
    const remote = toRemote(table('meal_slot'), meal, 'u1');
    expect(remote).toMatchObject({ user_id: 'u1', prepared: true, deleted: false, updated_at: T1 });
    expect(toLocal(table('meal_slot'), remote)).toEqual({ week_start: '2026-11-30', day: 1, slot: 'soir', recipe_id: 'curry', prepared: 1 });
    const recipe = { id: 'r', name: 'R', time: 10, servings: 2, shape: 'flower', tone: 'primary', tags: '["rapide"]', steps: '[]', source: 'perso', created_at: '0', updated_at: T1 };
    expect(toRemote(table('recipe'), recipe, 'u1').tags).toEqual(['rapide']);
    expect(toLocal(table('recipe'), toRemote(table('recipe'), recipe, 'u1')).tags).toBe('["rapide"]');
    // Photo et page d'origine : présentes dans les deux sens, null quand une ancienne version n'en envoie pas.
    const imported = { ...recipe, source: 'lien', image: 'https://assets.afcdn.com/x.jpg', source_url: 'https://www.marmiton.org/r.aspx' };
    expect(toLocal(table('recipe'), toRemote(table('recipe'), imported, 'u1'))).toMatchObject({ image: imported.image, source_url: imported.source_url });
    expect(toLocal(table('recipe'), toRemote(table('recipe'), recipe, 'u1'))).toMatchObject({ image: null, source_url: null });
  });
  it('les réglages sont une ligne par compte en ligne', () => {
    const remote = toRemote(table('settings'), { key: 'settings', value: '{"weeklyBudget":40}', updated_at: T1 }, 'u1');
    expect(remote).toEqual({ user_id: 'u1', value: { weeklyBudget: 40 }, updated_at: T1, deleted: false });
    expect(toLocal(table('settings'), remote)).toEqual({ key: 'settings', value: '{"weeklyBudget":40}' });
    expect(remoteMatch(table('settings'), ['settings'], 'u1')).toEqual({ user_id: 'u1' });
  });
  it('clé d’une ligne', () => {
    expect(pkOf(table('meal_slot'), { week_start: '2026-11-30', day: 0, slot: 'midi' })).toBe('["2026-11-30",0,"midi"]');
    expect(remoteMatch(table('meal_slot'), ['2026-11-30', 0, 'midi'], 'u1')).toEqual({ user_id: 'u1', week_start: '2026-11-30', day: 0, slot: 'midi' });
  });
});
