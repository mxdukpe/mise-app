import React from 'react';
import { Stack } from 'expo-router';
import { useTheme } from '../../../ThemeProvider';

// Pile de l'onglet Courses : Magasins proches s'ouvre par-dessus en gardant la barre de navigation.
export default function CoursesLayout() {
  const { colors } = useTheme();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.surface } }} />;
}
