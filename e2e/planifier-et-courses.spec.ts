import { expect, test } from '@playwright/test';

// Test de bout en bout, sur la version web de l'app et le vrai Supabase : une utilisatrice crée un compte, planifie
// un repas, le retrouve dans sa liste de courses, puis supprime son compte (le test ne laisse rien derrière lui).
// Même scénario que .maestro/planifier-et-courses.yaml (version mobile, voir docs/tests dans le README).
test('créer un compte, planifier un repas, le retrouver dans la liste de courses', async ({ page }) => {
  const email = `e2e-${Date.now()}@mise-test.fr`;

  await page.goto('/');
  await expect(page.getByText('Crée ton compte')).toBeVisible({ timeout: 60_000 });
  await page.getByTestId('email').fill(email);
  await page.getByTestId('mot-de-passe').fill('MiseTest-2026');
  await page.getByRole('button', { name: 'Créer mon compte' }).click();

  // Onboarding : réglages par défaut.
  await page.getByRole('button', { name: 'Passer' }).first().click({ timeout: 20_000 });

  // Semaine vide : choisir soi-même le Curry pour un créneau.
  await expect(page.getByText('Ta semaine est vide')).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: 'Choisir moi-même' }).click();
  await page.getByRole('button', { name: /^Curry de pois chiches/ }).click();
  await expect(page.getByRole('button', { name: /Curry de pois chiches, 25 minutes/ })).toBeVisible();

  // La liste de courses contient ses ingrédients.
  await page.getByRole('button', { name: 'Générer ma liste de courses' }).click();
  await expect(page.getByText('Pois chiches (boîte)')).toBeVisible();

  // Nettoyage : supprimer le compte depuis les Réglages.
  await page.getByRole('tab', { name: 'Semaine' }).click();
  await page.getByRole('button', { name: 'Réglages' }).click();
  await page.getByRole('button', { name: 'Supprimer mon compte' }).click();
  await page.getByTestId('confirmer-suppression').click();
  await expect(page.getByText('Crée ton compte')).toBeVisible({ timeout: 20_000 });
});
