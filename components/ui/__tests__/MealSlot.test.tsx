import React from 'react';
import { describe, expect, it, jest } from '@jest/globals';
import { screen, userEvent } from '@testing-library/react-native';
import { renderWithTheme } from '../../../test-utils';
import { MealSlot } from '../MealSlot';

const curry = { name: 'Curry de pois chiches', minutes: 25, cost: 1.28 };

describe('MealSlot', () => {
  it('créneau vide : propose d’ajouter un repas', async () => {
    const onAdd = jest.fn();
    await renderWithTheme(<MealSlot label="Midi" onAdd={onAdd} />);

    expect(screen.getByText('Ajouter un repas')).toBeOnTheScreen();
    await userEvent.setup().press(screen.getByRole('button', { name: 'Midi : ajouter un repas' }));
    expect(onAdd).toHaveBeenCalledTimes(1);
  });

  it('créneau rempli : affiche la recette, son temps et son coût, et se coche', async () => {
    const onToggleDone = jest.fn();
    const onOpen = jest.fn();
    await renderWithTheme(<MealSlot label="Soir" meal={curry} onOpen={onOpen} onToggleDone={onToggleDone} />);

    expect(screen.getByText('Curry de pois chiches')).toBeOnTheScreen();
    expect(screen.getByText(/25 min · 1,28/)).toBeOnTheScreen();
    expect(screen.queryByText('Ajouter un repas')).not.toBeOnTheScreen();

    const user = userEvent.setup();
    await user.press(screen.getByRole('togglebutton', { name: 'Marquer comme préparé : Curry de pois chiches' }));
    expect(onToggleDone).toHaveBeenCalledTimes(1);
    await user.press(screen.getByText('Curry de pois chiches'));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('repas préparé : VoiceOver le dit, et la coche est cochée', async () => {
    await renderWithTheme(<MealSlot label="Soir" meal={curry} done />);

    expect(screen.getByRole('button', { name: 'Soir : Curry de pois chiches, 25 minutes, 1 euro 28 la portion, préparé' })).toBeOnTheScreen();
    const check = screen.getByRole('togglebutton', { name: 'Annuler : Curry de pois chiches' });
    expect(check.props.accessibilityState).toMatchObject({ checked: true });
  });
});
