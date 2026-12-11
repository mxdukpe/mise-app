import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useTheme } from '../../ThemeProvider';
import { euro, euroSpoken } from '../../features/format';
import { AnimatedPressable, entering, usePressShape, useReduceMotion } from './motion';
import { RecipeThumb } from './RecipeThumb';
import { Tag } from './Tag';
import { BODY_SCALE } from './TopAppBar';

export type RecipeSummary = {
  name: string;
  time: number;
  servings: number;
  tags: string[];
  image?: string;
};

type Props = {
  recipe: RecipeSummary;
  cost: number; // coût d'une portion dans le magasin courant
  portions?: number; // portions des réglages ; sinon celles de la recette
  index: number; // rang dans la liste, pour l'apparition en cascade
  onPress: () => void;
  hint?: string;
};

const MEDIA = 64;

// Carte recette en ligne (choix d'une recette) : photo en polaroïd penché, nom, « 25 min · 4 pers. · 1,16 € »
// en mono, étiquettes en stickers. Feuille blanche bordée d'encre avec une ombre « sticker ».
export function RecipeCard({ recipe, cost, portions, index, onPress, hint = 'Ouvre la fiche recette' }: Props) {
  const servings = portions ?? recipe.servings;
  const { colors, type, shape, spacing, elevation } = useTheme();
  const reduced = useReduceMotion();
  const press = usePressShape(shape.lgPlus, shape.lg, 0.98);
  const label = `${recipe.name}. ${recipe.time} minutes, ${servings} portions, ${euroSpoken(cost)} par portion.${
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
        style={[
          styles.card,
          elevation.level2,
          { gap: spacing[3], padding: spacing[2], paddingRight: spacing[3], backgroundColor: colors.surfaceContainerLowest, borderColor: colors.outline },
          press.style,
        ]}
      >
        <View style={[styles.polaroid, { transform: [{ rotate: index % 2 ? '2deg' : '-2deg' }], borderColor: colors.outlineVariant, backgroundColor: colors.surfaceContainerLowest }]}>
          <RecipeThumb recipe={recipe} width={MEDIA} height={MEDIA} radius={3} />
        </View>
        <View style={[styles.body, { gap: 2 }]}>
          <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.titleMedium, { color: colors.onSurface }]}>{recipe.name}</Text>
          <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.mono, styles.num, { color: colors.onSurfaceVariant }]}>
            {recipe.time} min · {servings} pers. · {euro(cost)}
          </Text>
          {recipe.tags.length ? (
            <View style={[styles.tags, { gap: spacing[1], marginTop: spacing[1] }]}>
              {recipe.tags.slice(0, 3).map((t) => (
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
  card: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderRadius: 18 },
  polaroid: { padding: 4, borderWidth: 1, borderRadius: 6 },
  body: { flex: 1, minWidth: 0, justifyContent: 'center' },
  num: { fontVariant: ['tabular-nums'] },
  tags: { flexDirection: 'row', flexWrap: 'wrap' },
});
