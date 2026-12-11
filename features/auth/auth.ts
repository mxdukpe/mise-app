// Règles et messages de la connexion : fonctions pures, testées sans réseau.

export const PASSWORD_MIN = 8;

export type Credentials = { email: string; password: string };
export type CredentialErrors = { email?: string; password?: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

// Vérifie les champs avant d'appeler Supabase ; `null` si tout est bon.
export function checkCredentials({ email, password }: Credentials): CredentialErrors | null {
  const errors: CredentialErrors = {};
  if (!EMAIL.test(normalizeEmail(email))) errors.email = 'Entre une adresse e-mail valide, par exemple prenom@mail.fr';
  if (password.length < PASSWORD_MIN) errors.password = `Au moins ${PASSWORD_MIN} caractères`;
  return errors.email || errors.password ? errors : null;
}

// Message d'une inscription avec une adresse déjà prise : l'écran propose alors de passer à la connexion.
export const ACCOUNT_EXISTS = 'Un compte existe déjà avec cette adresse.';

// Traduit une erreur de Supabase Auth en message pour l'utilisatrice (code d'erreur, sinon nom de l'erreur).
export function authMessage(error: { code?: string; name?: string; message?: string } | null | undefined): string {
  if (!error) return '';
  if (error.name === 'AuthRetryableFetchError' || /network|fetch/i.test(error.message ?? '')) {
    return 'Pas de connexion internet. Vérifie ton réseau et réessaie.';
  }
  switch (error.code) {
    case 'invalid_credentials':
      return 'E-mail ou mot de passe incorrect.';
    case 'user_already_exists':
    case 'email_exists':
      return ACCOUNT_EXISTS;
    case 'weak_password':
      return `Mot de passe trop faible : au moins ${PASSWORD_MIN} caractères.`;
    case 'email_address_invalid':
      return 'Cette adresse e-mail n’est pas acceptée.';
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return 'Trop d’essais d’affilée. Attends une minute et réessaie.';
    case 'email_not_confirmed':
      return 'Ce compte n’est pas encore confirmé.';
    default:
      return 'Ça n’a pas marché. Réessaie dans un instant.';
  }
}
