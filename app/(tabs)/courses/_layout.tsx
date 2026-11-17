import React from 'react';
import { Stack } from 'expo-router';
import { useTheme } from '../../../ThemeProvider';

// Pile de l'onglet Courses : Magasins proches (lot 3) s'ouvrira par-dessus en gardant la barre de navigation.
export default function CoursesLayout() {
  const { colors } = useTheme();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.surface } }} />;
}
