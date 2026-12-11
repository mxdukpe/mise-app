import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useTheme } from '../../ThemeProvider';
import { euro, euroSpoken } from '../../features/format';
import { AnimatedPressable, entering, usePressShape, useReduceMotion } from './motion';
import { RecipeThumb } from './RecipeThumb';
import { Tag } from './Tag';
import { BODY_SCALE } from './TopAppBar';
import type { RecipeSummary } from './RecipeCard';

type Props = {
  recipe: RecipeSummary;
  cost: number;
  index: number;
  onPress: () => void;
};

const TAPES = ['peche', 'matcha', 'bonbon', 'alu'] as const;

// Fiche recette en polaroïd, pour les grilles (Recettes, Découvrir) : photo, nom, temps et prix en mono, première
// étiquette en sticker sur la photo, bout de scotch en haut. Les fiches penchent un peu, une à gauche, une à droite.
export function RecipePolaroid({ recipe, cost, index, onPress }: Props) {
  const { colors, type, spacing, elevation } = useTheme();
  const reduced = useReduceMotion();
  const press = usePressShape(6, 10, 0.97);
  const tilt = reduced ? 0 : [-1.6, 1.2, 1.8, -1.2][index % 4];
  const tag = recipe.tags[0];
  const label = `${recipe.name}. ${recipe.time} minutes, ${euroSpoken(cost)} par portion.${recipe.tags.length ? ` ${recipe.tags.join(', ')}.` : ''}`;
  return (
    <Animated.View entering={entering(index, reduced)} style={[styles.wrap, { transform: [{ rotate: `${tilt}deg` }] }]}>
      <View
        pointerEvents="none"
        style={[styles.tape, { backgroundColor: colors[TAPES[index % TAPES.length]], transform: [{ rotate: index % 2 ? '5deg' : '-5deg' }] }]}
      />
      <AnimatedPressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint="Ouvre la fiche recette"
        onPress={onPress}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        style={[styles.card, elevation.level2, { padding: 7, paddingBottom: spacing[3], backgroundColor: colors.surfaceContainerLowest, borderColor: colors.outline }, press.style]}
      >
        <View>
          <RecipeThumb recipe={recipe} width="100%" height={124} radius={3} />
          {tag ? (
            <View style={styles.sticker}>
              <Tag label={tag} />
            </View>
          ) : null}
        </View>
        <Text maxFontSizeMultiplier={BODY_SCALE} numberOfLines={2} style={[type.titleSmall, { color: colors.onSurface, marginTop: spacing[2] }]}>
          {recipe.name}
        </Text>
        <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.monoSmall, styles.num, { color: colors.onSurfaceVariant, marginTop: 2 }]}>
          {recipe.time} min · {euro(cost)}
        </Text>
      </AnimatedPressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  card: { borderWidth: 1.5, borderRadius: 6 },
  tape: { position: 'absolute', top: -8, alignSelf: 'center', width: 56, height: 18, opacity: 0.85, zIndex: 2 },
  sticker: { position: 'absolute', right: 6, bottom: 6 },
  num: { fontVariant: ['tabular-nums'] },
});
