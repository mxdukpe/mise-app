import { describe, expect, it } from '@jest/globals';
import { applyForced, setForcedState } from './forcedState';

describe('applyForced', () => {
  it('garde le vrai état sans forçage', () => {
    expect(applyForced('ready', null)).toBe('ready');
  });
  it('remplace par chargement, vide ou erreur', () => {
    expect(applyForced('ready', 'loading')).toBe('loading');
    expect(applyForced('ready', 'empty')).toBe('empty');
    expect(applyForced('empty', 'error')).toBe('error');
  });
  it('garde le contenu en hors ligne (le bandeau suffit)', () => {
    expect(applyForced('ready', 'offline')).toBe('ready');
  });
  it('se remet à zéro', () => {
    setForcedState('error');
    setForcedState(null);
    expect(applyForced('ready', null)).toBe('ready');
  });
});
