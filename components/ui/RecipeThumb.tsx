import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useTheme } from '../../ThemeProvider';
import { recipeImage } from '../../data/recipeImages';
import { Palette } from '../../theme';

// Pastel d'une recette sans photo : d'après sa première étiquette parlante, sinon d'après son nom.
const TAG_TINT: Record<string, keyof Palette> = {
  béninois: 'matcha',
  végé: 'wasabi',
  'petit-déj': 'peche',
  goûter: 'bonbon',
  protéiné: 'alu',
  rapide: 'alu',
  'pas cher': 'peche',
};
const TINTS: (keyof Palette)[] = ['peche', 'matcha', 'bonbon', 'alu', 'wasabi'];
export function recipeTint(recipe: { name: string; tags: string[] }): keyof Palette {
  const tag = recipe.tags.find((t) => TAG_TINT[t]);
  if (tag) return TAG_TINT[tag];
  const n = [...recipe.name].reduce((a, c) => a + c.charCodeAt(0), 0);
  return TINTS[n % TINTS.length];
}

type Props = {
  recipe: { name: string; tags: string[]; image?: string };
  width: number | `${number}%`;
  height: number;
  radius?: number;
};

// Image d'une recette dans le carnet : sa photo, ou, sans photo (ou photo qui ne s'affiche pas), un carré pastel où
// son nom est écrit à la main, comme une étiquette collée sur un bocal. Purement décorative pour VoiceOver.
export function RecipeThumb({ recipe, width, height, radius = 6 }: Props) {
  const { colors, fonts } = useTheme();
  const [broken, setBroken] = useState(false);
  const source = broken ? null : recipeImage(recipe.image);
  const small = height < 80;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.box, { width, height, borderRadius: radius, backgroundColor: colors[recipeTint(recipe)] as string }]}
    >
      {source ? (
        <Image source={source} contentFit="cover" cachePolicy="disk" onError={() => setBroken(true)} style={StyleSheet.absoluteFill} />
      ) : (
        <Text
          numberOfLines={small ? 2 : 3}
          adjustsFontSizeToFit
          maxFontSizeMultiplier={1}
          style={[styles.hand, { fontFamily: fonts.hand, fontSize: small ? 15 : 24, lineHeight: small ? 16 : 26, color: INK }]}
        >
          {small ? recipe.name.split(/[\s(]+/)[0] : recipe.name}
        </Text>
      )}
    </View>
  );
}

const INK = '#1A1714';

const styles = StyleSheet.create({
  box: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center', padding: 6 },
  hand: { textAlign: 'center' },
});
