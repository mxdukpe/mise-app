import React from 'react';
import { Stack } from 'expo-router';
import { useTheme } from '../../../ThemeProvider';

// Pile de l'onglet Recettes : Découvrir s'ouvre par-dessus en gardant la barre de navigation, comme dans le prototype.
export default function RecettesLayout() {
  const { colors } = useTheme();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.surface } }} />;
}
