import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../ThemeProvider';

// Lignes groupées sur une feuille blanche bordée d'encre, séparées par un fin trait de papier.
// Sert à la liste de courses, aux ingrédients d'une fiche ou d'une création, et aux réglages.
export function ListGroup({ children }: { children: React.ReactNode }) {
  const { colors, elevation } = useTheme();
  return (
    <View style={[elevation.level2, styles.shadowHost]}>
      <View style={[styles.group, { borderColor: colors.outline, backgroundColor: colors.outlineVariant }]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  shadowHost: { borderRadius: 18 },
  group: { overflow: 'hidden', gap: 1, borderRadius: 18, borderWidth: 1.5 },
});
