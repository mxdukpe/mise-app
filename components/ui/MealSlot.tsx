import React, { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useTheme } from '../../ThemeProvider';
import { springs } from '../../theme';
import { euro, euroSpoken } from '../../features/format';
import { springFor, useReduceMotion } from './motion';
import { BODY_SCALE } from './TopAppBar';

export type Meal = { name: string; minutes: number; cost: number };

type Props = {
  label: string; // « Midi », « Soir »
  meal?: Meal; // absent : créneau vide
  done?: boolean;
  added?: boolean; // vient d'être choisi : il apparaît en ressort
  onAdd?: () => void;
  onOpen?: () => void;
  onToggleDone?: () => void;
  onMore?: () => void; // appui long : feuille « Remplacer · Retirer » (05b)
  onReplace?: () => void; // actions VoiceOver, sans passer par la feuille
  onRemove?: () => void;
};

const CHECK = 32;

// Créneau repas (mi-slot) : vide en pointillés (« Ajouter un repas »), rempli avec temps et coût par portion,
// préparé en primaryContainer et shape.xl. La coche tourne en ressort ; un repas non coché reste un état neutre.
export function MealSlot({ label, meal, done = false, added, onAdd, onOpen, onToggleDone, onMore, onReplace, onRemove }: Props) {
  const { colors, type, shape, size, spacing } = useTheme();
  const reduced = useReduceMotion();
  const enter = useSharedValue(added ? 0 : 1);

  useEffect(() => {
    if (added) enter.value = reduced ? withSpring(1, springs.effects) : withSpring(1, springs.spatialFast);
  }, [added, reduced, enter]);
  const enterStyle = useAnimatedStyle(() => ({
    opacity: 0.2 + 0.8 * enter.value,
    transform: reduced ? [] : [{ scale: 0.88 + 0.12 * enter.value }],
  }));

  if (!meal) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label} : ajouter un repas`}
        onPress={onAdd}
        style={({ pressed }) => [
          styles.empty,
          {
            minHeight: 72,
            gap: spacing[1],
            paddingVertical: spacing[2],
            paddingLeft: spacing[4],
            paddingRight: spacing[2],
            borderRadius: shape.lg,
            borderColor: colors.outline,
            backgroundColor: colors.surfaceContainerHigh,
            opacity: pressed ? 0.88 : 1,
          },
        ]}
      >
        <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.labelMedium, styles.label, { color: colors.onSurfaceVariant }]}>{label}</Text>
        <View style={[styles.row, { gap: spacing[1] }]}>
          <MaterialIcons name="add" size={20} color={colors.primary} />
          <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.titleMedium, { color: colors.primary }]}>Ajouter un repas</Text>
        </View>
      </Pressable>
    );
  }

  const ink = done ? colors.onPrimaryContainer : colors.onSurface;
  const inkVariant = done ? colors.onPrimaryContainer : colors.onSurfaceVariant;
  return (
    <Animated.View style={enterStyle}>
      <DoneSurface done={done}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label} : ${meal.name}, ${meal.minutes} minutes, ${euroSpoken(meal.cost)} la portion${done ? ', préparé' : ''}`}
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
          style={[styles.open, { gap: 2, paddingVertical: spacing[1] }]}
        >
          <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.labelMedium, styles.label, { color: inkVariant }]}>{label}</Text>
          <Text maxFontSizeMultiplier={BODY_SCALE} numberOfLines={1} style={[type.titleMedium, { color: ink }]}>
            {meal.name}
          </Text>
          <View style={[styles.row, { gap: spacing[1] }]}>
            <MaterialIcons name="schedule" size={16} color={inkVariant} />
            <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyMedium, styles.num, { color: inkVariant }]}>
              {meal.minutes} min · {euro(meal.cost)}
            </Text>
          </View>
        </Pressable>
        <Pressable
          accessibilityRole="togglebutton"
          accessibilityLabel={`${done ? 'Annuler : ' : 'Marquer comme préparé : '}${meal.name}`}
          accessibilityState={{ checked: done }}
          onPress={onToggleDone}
          style={[styles.center, { width: size.tapMin, height: size.tapMin }]}
        >
          <Check done={done} />
        </Pressable>
      </DoneSurface>
    </Animated.View>
  );
}

// Fond du créneau : surfaceContainerLow → primaryContainer en `effects`, rayon shape.lg → shape.xl en ressort.
function DoneSurface({ done, children }: { done: boolean; children: React.ReactNode }) {
  const { colors, shape, spacing, elevation } = useTheme();
  const reduced = useReduceMotion();
  const p = useSharedValue(done ? 1 : 0);
  const r = useSharedValue(done ? 1 : 0);
  useEffect(() => {
    p.value = withSpring(done ? 1 : 0, springs.effects);
    r.value = reduced ? (done ? 1 : 0) : withSpring(done ? 1 : 0, springs.spatialDefault);
  }, [done, reduced, p, r]);
  const style = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(p.value, [0, 1], [colors.surfaceContainerLow, colors.primaryContainer]),
    borderRadius: shape.lg + (shape.xl - shape.lg) * r.value,
    shadowOpacity: elevation.level1.shadowOpacity * (1 - p.value),
  }));
  return (
    <Animated.View
      style={[
        styles.row,
        elevation.level1,
        { minHeight: 72, gap: spacing[2], paddingVertical: spacing[2], paddingLeft: spacing[4], paddingRight: spacing[2] },
        style,
      ]}
    >
      {children}
    </Animated.View>
  );
}

// Coche du créneau : cercle à contour → carré arrondi primary penché de 8°, avec un « éclat » en ressort quand on coche.
function Check({ done }: { done: boolean }) {
  const { colors, shape } = useTheme();
  const reduced = useReduceMotion();
  const p = useSharedValue(done ? 1 : 0);
  const burst = useSharedValue(1);
  const prev = useRef(done);
  useEffect(() => {
    p.value = withSpring(done ? 1 : 0, springFor(reduced, 'spatialFast'));
    // L'éclat ne se joue qu'au moment où l'on coche, pas à l'affichage d'un repas déjà préparé.
    const justChecked = done && !prev.current;
    prev.current = done;
    if (justChecked && !reduced) burst.value = withSequence(withTiming(0, { duration: 0 }), withSpring(1, springs.spatialFast));
  }, [done, reduced, p, burst]);
  const style = useAnimatedStyle(() => ({
    borderRadius: CHECK / 2 + (shape.md - CHECK / 2) * p.value,
    backgroundColor: interpolateColor(p.value, [0, 1], ['transparent', colors.primary]),
    borderColor: interpolateColor(p.value, [0, 1], [colors.outline, colors.primary]),
    transform: reduced
      ? []
      : [{ scale: 0.6 + 0.4 * burst.value }, { rotate: `${-8 * p.value - 32 * (1 - burst.value) * p.value}deg` }],
  }));
  return (
    <Animated.View style={[styles.check, style]}>
      {done ? <MaterialIcons name="check" size={20} color={colors.onPrimary} /> : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  empty: { borderWidth: 2, borderStyle: 'dashed', justifyContent: 'center', alignItems: 'flex-start' },
  row: { flexDirection: 'row', alignItems: 'center' },
  open: { flex: 1, minWidth: 0 },
  label: { textTransform: 'uppercase' },
  num: { fontVariant: ['tabular-nums'] },
  center: { alignItems: 'center', justifyContent: 'center' },
  check: { width: CHECK, height: CHECK, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
