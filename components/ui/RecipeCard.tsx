import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useTheme } from '../../ThemeProvider';
import { euro, euroSpoken } from '../../features/format';
import { ExpressiveShape, ShapeName, ShapeTone } from './ExpressiveShape';
import { AnimatedPressable, entering, usePressShape, useReduceMotion } from './motion';
import { Tag } from './Tag';
import { BODY_SCALE } from './TopAppBar';

export type RecipeSummary = {
  name: string;
  time: number;
  servings: number;
  tags: string[];
  shape: ShapeName;
  tone: ShapeTone;
};

type Props = {
  recipe: RecipeSummary;
  cost: number; // coût d'une portion dans le magasin courant
  index: number; // rang dans la liste, pour l'apparition en cascade
  onPress: () => void;
  hint?: string;
};

const MEDIA = 64;

// Carte recette (mi-recipe) : vignette en forme Expressive avec l'initiale, nom, « 25 min · 4 pers. · 1,16 € / portion », étiquettes.
export function RecipeCard({ recipe, cost, index, onPress, hint = 'Ouvre la fiche recette' }: Props) {
  const { colors, type, shape, spacing, elevation } = useTheme();
  const reduced = useReduceMotion();
  const press = usePressShape(shape.lg, shape.xl, 0.98);
  const label = `${recipe.name}. ${recipe.time} minutes, ${recipe.servings} portions, ${euroSpoken(cost)} par portion.${
    recipe.tags.length ? ` ${recipe.tags.join(', ')}.` : ''
  }`;

  return (
    <Animated.View entering={entering(index, reduced)}>
      <AnimatedPressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={hint}
        onPress={onPress}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        style={[styles.card, elevation.level1, { gap: spacing[3], padding: spacing[3], backgroundColor: colors.surfaceContainerLow }, press.style]}
      >
        <View style={styles.media}>
          <View style={StyleSheet.absoluteFill}>
            <ExpressiveShape name={recipe.shape} size={MEDIA} tone={recipe.tone} />
          </View>
          <Text maxFontSizeMultiplier={1} style={[type.headlineSmall, styles.initial, { color: colors.onTertiaryContainer }]}>
            {recipe.name.charAt(0)}
          </Text>
        </View>
        <View style={[styles.body, { gap: spacing[1] }]}>
          <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.titleMedium, { color: colors.onSurface }]}>{recipe.name}</Text>
          <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyMedium, styles.num, { color: colors.onSurfaceVariant }]}>
            {recipe.time} min · {recipe.servings} pers. · {euro(cost)} / portion
          </Text>
          {recipe.tags.length ? (
            <View style={[styles.tags, { gap: spacing[1], marginTop: 2 }]}>
              {recipe.tags.map((t) => (
                <Tag key={t} label={t} />
              ))}
            </View>
          ) : null}
        </View>
      </AnimatedPressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row' },
  media: { width: MEDIA, height: MEDIA, alignItems: 'center', justifyContent: 'center' },
  initial: { fontSize: 26, lineHeight: 30 },
  body: { flex: 1, minWidth: 0, justifyContent: 'center' },
  num: { fontVariant: ['tabular-nums'] },
  tags: { flexDirection: 'row', flexWrap: 'wrap' },
});
