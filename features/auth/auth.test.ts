import { describe, expect, it } from '@jest/globals';
import { authMessage, checkCredentials, normalizeEmail } from './auth';

describe('checkCredentials', () => {
  it('accepte une adresse et un mot de passe valides', () => {
    expect(checkCredentials({ email: ' Anais@Mail.fr ', password: 'courgette' })).toBeNull();
  });
  it('refuse une adresse sans domaine', () => {
    expect(checkCredentials({ email: 'anais@', password: 'courgette' })?.email).toBeDefined();
  });
  it('refuse un mot de passe de moins de 8 caractères', () => {
    const errors = checkCredentials({ email: 'anais@mail.fr', password: 'court' });
    expect(errors?.password).toBe('Au moins 8 caractères');
    expect(errors?.email).toBeUndefined();
  });
});

describe('normalizeEmail', () => {
  it('retire les espaces et passe en minuscules', () => {
    expect(normalizeEmail('  Anais@Mail.FR ')).toBe('anais@mail.fr');
  });
});

describe('authMessage', () => {
  it('traduit les erreurs connues', () => {
    expect(authMessage({ code: 'invalid_credentials' })).toBe('E-mail ou mot de passe incorrect.');
    expect(authMessage({ code: 'user_already_exists' })).toContain('existe déjà');
  });
  it('reconnaît une coupure réseau', () => {
    expect(authMessage({ name: 'AuthRetryableFetchError', message: 'fetch failed' })).toContain('Pas de connexion internet');
  });
  it('a un message par défaut et rien sans erreur', () => {
    expect(authMessage({ code: 'inconnu' })).toBe('Ça n’a pas marché. Réessaie dans un instant.');
    expect(authMessage(null)).toBe('');
  });
});
