import React, { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useTheme } from '../../ThemeProvider';
import { springs } from '../../theme';
import { euro, euroSpoken } from '../../features/format';
import { springFor, useReduceMotion } from './motion';
import { RecipeThumb } from './RecipeThumb';
import { BODY_SCALE } from './TopAppBar';

// cost : prix du repas pour `portions` portions (une seule si absent).
export type Meal = { name: string; minutes: number; cost: number; portions?: number; recipe?: { name: string; tags: string[]; image?: string } };

type Props = {
  label: string; // « Petit-déj », « Midi », « Goûter », « Dîner »
  color?: string; // pastel du repas, pour son étiquette
  meal?: Meal; // absent : créneau vide
  done?: boolean;
  added?: boolean; // vient d'être choisi : il apparaît en ressort
  onAdd?: () => void;
  onOpen?: () => void;
  onToggleDone?: () => void;
  onMore?: () => void; // appui long : feuille « Remplacer · Retirer »
  onReplace?: () => void; // actions VoiceOver, sans passer par la feuille
  onRemove?: () => void;
};

const CHECK = 30;
const THUMB = 48;
const INK = '#1A1714'; // texte sur les pastels, en clair comme en sombre

// Repas du jour, style carnet : feuille blanche bordée d'encre avec une ombre « sticker », photo en polaroïd penché,
// étiquette du repas sur son pastel, temps et prix en mono. Préparé : la carte passe en matcha et la coche se remplit.
// Créneau vide : cadre en pointillés « + Ajouter un repas ».
export function MealSlot({ label, color, meal, done = false, added, onAdd, onOpen, onToggleDone, onMore, onReplace, onRemove }: Props) {
  const { colors, type, spacing, elevation, fonts } = useTheme();
  const reduced = useReduceMotion();
  const enter = useSharedValue(added ? 0 : 1);
  const tint = color ?? colors.peche;

  useEffect(() => {
    if (added) enter.value = reduced ? withSpring(1, springs.effects) : withSpring(1, springs.spatialFast);
  }, [added, reduced, enter]);
  const enterStyle = useAnimatedStyle(() => ({
    opacity: 0.2 + 0.8 * enter.value,
    transform: reduced ? [] : [{ scale: 0.88 + 0.12 * enter.value }],
  }));

  const pill = (
    <View style={[styles.pill, { backgroundColor: tint }]}>
      <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.labelSmall, styles.upper, { color: INK }]}>{label}</Text>
    </View>
  );

  if (!meal) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label} : ajouter un repas`}
        onPress={onAdd}
        style={({ pressed }) => [
          styles.empty,
          { minHeight: 64, gap: spacing[3], paddingHorizontal: spacing[3], borderColor: colors.outline, opacity: pressed ? 0.7 : 1 },
        ]}
      >
        {pill}
        <View style={[styles.row, { gap: spacing[1] }]}>
          <MaterialIcons name="add" size={18} color={colors.onSurface} />
          <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.mono, { color: colors.onSurface, fontFamily: fonts.monoBold }]}>Ajouter un repas</Text>
        </View>
      </Pressable>
    );
  }

  const ink = done ? INK : colors.onSurface;
  const inkVariant = done ? INK : colors.onSurfaceVariant;
  return (
    <Animated.View style={enterStyle}>
      <View
        style={[
          styles.row,
          styles.card,
          elevation.level2,
          {
            minHeight: 72,
            gap: spacing[3],
            padding: spacing[2],
            paddingRight: spacing[1],
            borderColor: colors.outline,
            backgroundColor: done ? colors.matcha : colors.surfaceContainerLowest,
          },
        ]}
      >
        <View style={[styles.polaroid, { borderColor: colors.outlineVariant, backgroundColor: colors.surfaceContainerLowest, transform: [{ rotate: '-3deg' }] }]}>
          <RecipeThumb recipe={meal.recipe ?? { name: meal.name, tags: [] }} width={THUMB} height={THUMB} radius={3} />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label} : ${meal.name}, ${meal.minutes} minutes, ${meal.portions && meal.portions > 1 ? `${meal.portions} portions, ${euroSpoken(meal.cost)}` : `${euroSpoken(meal.cost)} la portion`}${done ? ', préparé' : ''}`}
          accessibilityHint="Ouvre la fiche recette"
          accessibilityActions={[
            ...(onReplace ? [{ name: 'replace', label: 'Remplacer' }] : []),
            ...(onRemove ? [{ name: 'remove', label: 'Retirer du planning' }] : []),
          ]}
          onAccessibilityAction={({ nativeEvent }) => {
            if (nativeEvent.actionName === 'replace') onReplace?.();
            if (nativeEvent.actionName === 'remove') onRemove?.();
          }}
          onPress={onOpen}
          onLongPress={onMore}
          style={[styles.open, { gap: 3 }]}
        >
          {pill}
          <Text maxFontSizeMultiplier={BODY_SCALE} numberOfLines={1} style={[type.titleMedium, { color: ink }]}>
            {meal.name}
          </Text>
          <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.monoSmall, styles.num, { color: inkVariant }]}>
            {meal.minutes} min · {meal.portions && meal.portions > 1 ? `${meal.portions} pers. · ` : ''}{euro(meal.cost)}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="togglebutton"
          accessibilityLabel={`${done ? 'Annuler : ' : 'Marquer comme préparé : '}${meal.name}`}
          accessibilityState={{ checked: done }}
          onPress={onToggleDone}
          style={[styles.center, styles.tap]}
        >
          <Check done={done} />
        </Pressable>
      </View>
    </Animated.View>
  );
}

// Coche : cercle en pointillés → rond matcha bordé d'encre avec une coche, et un petit « pop » quand on coche.
function Check({ done }: { done: boolean }) {
  const { colors } = useTheme();
  const reduced = useReduceMotion();
  const burst = useSharedValue(1);
  const prev = useRef(done);
  useEffect(() => {
    // Le pop ne se joue qu'au moment où l'on coche, pas à l'affichage d'un repas déjà préparé.
    const justChecked = done && !prev.current;
    prev.current = done;
    if (justChecked && !reduced) burst.value = withSequence(withTiming(0.6, { duration: 0 }), withSpring(1, springFor(reduced, 'spatialFast')));
  }, [done, reduced, burst]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: burst.value }] }));
  return (
    <Animated.View
      style={[
        styles.check,
        { borderColor: done ? INK : colors.outline, borderStyle: done ? 'solid' : 'dashed', backgroundColor: done ? colors.surfaceContainerLowest : 'transparent' },
        style,
      ]}
    >
      {done ? <MaterialIcons name="check" size={20} color={INK} /> : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  empty: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderStyle: 'dashed', borderRadius: 18 },
  card: { borderWidth: 1.5, borderRadius: 18 },
  polaroid: { padding: 3, borderWidth: 1, borderRadius: 5 },
  row: { flexDirection: 'row', alignItems: 'center' },
  open: { flex: 1, minWidth: 0, alignItems: 'flex-start' },
  pill: { borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 },
  upper: { textTransform: 'uppercase' },
  num: { fontVariant: ['tabular-nums'] },
  center: { alignItems: 'center', justifyContent: 'center' },
  tap: { width: 44, height: 44 },
  check: { width: CHECK, height: CHECK, borderRadius: CHECK / 2, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});
