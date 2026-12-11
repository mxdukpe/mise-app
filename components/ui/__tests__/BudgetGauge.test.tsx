import React from 'react';
import { describe, expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { renderWithTheme } from '../../../test-utils';
import { BudgetGauge } from '../BudgetGauge';

describe('BudgetGauge', () => {
  it('sous 85 % du budget : ce qu’il reste, en gros sur le ticket', async () => {
    await renderWithTheme(<BudgetGauge spent={12.12} budget={40} />);
    expect(screen.getByText('IL TE RESTE')).toBeOnTheScreen();
    expect(screen.getByLabelText('Il te reste 27,88 €')).toHaveTextContent('27,88 €');
  });

  it('entre 85 et 100 % : alerte « presque au budget »', async () => {
    await renderWithTheme(<BudgetGauge spent={36} budget={40} />);
    expect(screen.getByText('Presque au budget')).toBeOnTheScreen();
  });

  it('au-delà du budget : le dépassement', async () => {
    await renderWithTheme(<BudgetGauge spent={43.47} budget={40} />);
    expect(screen.getByText(/Budget dépassé de 3,47/)).toBeOnTheScreen();
  });

  it('VoiceOver lit le montant et le budget', async () => {
    await renderWithTheme(<BudgetGauge spent={12.12} budget={40} />);
    expect(screen.getByLabelText('12 euros 12 sur 40 euros')).toBeOnTheScreen();
  });
});
