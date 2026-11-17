import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useTheme } from '../../ThemeProvider';
import { springs } from '../../theme';
import { Button } from './Button';
import { useReduceMotion } from './motion';
import { Tag } from './Tag';

type Props = {
  name: string;
  address: string;
  distance: string; // « 650 m », « 1,2 km »
  walkMinutes: number;
  open: string; // « Ouvert · ferme à 20 h »
  mine: boolean; // enseigne choisie dans les réglages : on peut y faire ses courses
  current: boolean; // magasin de la liste
  selected: boolean; // sélectionné sur la carte
  onSelect: () => void;
  onShopHere: () => void;
  onRoute: () => void;
};

// Carte magasin (mi-store) : logo à l'initiale, distance, adresse, horaires ; « Faire mes courses ici » pour
// une de ses enseignes, « Itinéraire » toujours. Sélectionnée : shape.xl et secondaryContainer.
export function StoreCard({ name, address, distance, walkMinutes, open, mine, current, selected, onSelect, onShopHere, onRoute }: Props) {
  const { colors, type, shape, spacing, elevation, fonts } = useTheme();
  const reduced = useReduceMotion();
  const s = useSharedValue(selected ? 1 : 0);
  useEffect(() => {
    s.value = reduced ? withSpring(selected ? 1 : 0, springs.effects) : withSpring(selected ? 1 : 0, springs.spatialDefault);
  }, [selected, reduced, s]);
  const card = useAnimatedStyle(() => ({
    borderRadius: shape.lg + (shape.xl - shape.lg) * s.value,
    backgroundColor: interpolateColor(s.value, [0, 1], [colors.surfaceContainerLow, colors.secondaryContainer]),
  }));

  return (
    <Animated.View style={[elevation.level1, { gap: spacing[3], padding: spacing[4] }, card]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name}, ${address}, ${distance}, ${walkMinutes} minutes à pied, ${open}`}
        accessibilityState={{ selected }}
        onPress={onSelect}
        style={[styles.top, { gap: spacing[3], borderRadius: shape.md }]}
      >
        <View
          style={[
            styles.logo,
            { borderRadius: shape.md, backgroundColor: mine ? colors.primaryContainer : colors.surfaceContainerHighest },
          ]}
        >
          <Text style={[type.titleLarge, styles.logoText, { fontFamily: fonts.bodyBold, color: mine ? colors.onPrimaryContainer : colors.onSurfaceVariant }]}>{name.charAt(0)}</Text>
        </View>
        <View style={[styles.body, { gap: 2 }]}>
          <View style={[styles.row, { gap: spacing[3] }]}>
            <Text style={[type.titleMedium, styles.name, { color: colors.onSurface }]}>{name}</Text>
            <Text style={[type.titleSmall, styles.num, { color: colors.onSurface }]}>{distance}</Text>
          </View>
          <Text style={[type.bodyMedium, { color: colors.onSurfaceVariant }]}>
            {address} · {walkMinutes} min à pied
          </Text>
          <Text style={[type.titleSmall, { color: colors.primary }]}>{open}</Text>
        </View>
      </Pressable>
      <View style={[styles.actions, { gap: spacing[2] }]}>
        {mine ? (
          current ? (
            <Tag label="Magasin de ta liste" tone="primary" large icon="check" />
          ) : (
            <Button label="Faire mes courses ici" onPress={onShopHere} />
          )
        ) : null}
        <Button label="Itinéraire" variant="outlined" icon="directions" onPress={onRoute} hint={`Ouvre Plans pour aller à ${name}`} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row' },
  logo: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  logoText: { fontSize: 18, lineHeight: 22 },
  body: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  name: { flexShrink: 1 },
  num: { fontVariant: ['tabular-nums'] },
  actions: { flexDirection: 'row', flexWrap: 'wrap' },
});
