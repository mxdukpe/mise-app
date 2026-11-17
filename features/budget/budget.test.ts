import { describe, expect, it } from '@jest/globals';
import { budgetMessage, budgetTier } from './budget';

describe('paliers du budget', () => {
  it('reste en primary sous 85 %', () => {
    expect(budgetTier(12.12, 40)).toBe('primary');
    expect(budgetTier(33.99, 40)).toBe('primary');
    expect(budgetMessage(12.12, 40)).toBe('Il te reste 27,88 €');
  });

  it('passe en warning de 85 à 100 %', () => {
    expect(budgetTier(34, 40)).toBe('warning');
    expect(budgetTier(40, 40)).toBe('warning');
    expect(budgetMessage(36.8, 40)).toBe('Presque au budget');
  });

  it('passe en error au-delà du budget', () => {
    expect(budgetTier(40.01, 40)).toBe('error');
    expect(budgetMessage(44.2, 40)).toBe('Budget dépassé de 4,20 €');
  });

  it('ne divise pas par zéro', () => {
    expect(budgetTier(0, 0)).toBe('primary');
  });
});
