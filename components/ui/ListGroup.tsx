import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../ThemeProvider';

// Lignes groupées (mi-list) : shape.lg, séparées par 2 px de surfaceContainer.
// Sert à la liste de courses, aux ingrédients d'une fiche ou d'une création, et aux réglages.
export function ListGroup({ children }: { children: React.ReactNode }) {
  const { colors, shape } = useTheme();
  return <View style={[styles.group, { borderRadius: shape.lg, backgroundColor: colors.surfaceContainer }]}>{children}</View>;
}

const styles = StyleSheet.create({
  group: { overflow: 'hidden', gap: 2 },
});
