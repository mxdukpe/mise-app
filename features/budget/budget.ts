import { euro } from '../format';

// Paliers du budget : moins de 85 % → primary, de 85 à 100 % → warning, au-delà → error.
export type BudgetTier = 'primary' | 'warning' | 'error';

export function budgetTier(spent: number, budget: number): BudgetTier {
  const ratio = budget > 0 ? spent / budget : 0;
  return ratio > 1 ? 'error' : ratio >= 0.85 ? 'warning' : 'primary';
}

// Message de la jauge, toujours accompagné d'une icône hors du palier primary (error et primary se ressemblent en luminosité).
export function budgetMessage(spent: number, budget: number) {
  const tier = budgetTier(spent, budget);
  if (tier === 'error') return `Budget dépassé de ${euro(spent - budget)}`;
  if (tier === 'warning') return 'Presque au budget';
  return `Il te reste ${euro(budget - spent)}`;
}
