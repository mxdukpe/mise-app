import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useTheme } from '../ThemeProvider';
import { springFor, useReduceMotion } from './ui/motion';
import { DAYS } from '../features/planning/week';
import { COMPACT_SCALE } from './ui/TopAppBar';

type Props = {
  selected: number;
  onSelect: (day: number) => void;
  today: number; // -1 si aujourd'hui n'est pas dans la semaine affichée
  dayNumber: (day: number) => number; // 26, 27…
  meals: (day: number) => number; // repas planifiés ce jour-là
  slots: number; // repas planifiés par jour (1 à 4)
};

const HEIGHT = 64;
const DOT = 5;

// Barre des 7 jours, en onglets de carnet : feuille blanche bordée d'encre avec le jour (mono), sa date et un point
// par repas, plein s'il est planifié. Le jour choisi passe à l'encre ; aujourd'hui a sa pastille orange.
export function DaySelector({ selected, onSelect, today, dayNumber, meals, slots }: Props) {
  return (
    <View accessibilityRole="tablist" accessibilityLabel="Jours de la semaine" style={styles.row}>
      {DAYS.map((d, i) => (
        <DayPill
          key={d.short}
          day={d}
          number={dayNumber(i)}
          isToday={i === today}
          selected={i === selected}
          meals={meals(i)}
          slots={slots}
          onPress={() => onSelect(i)}
        />
      ))}
    </View>
  );
}

type DayPillProps = {
  day: (typeof DAYS)[number];
  number: number;
  isToday: boolean;
  selected: boolean;
  meals: number;
  slots: number;
  onPress: () => void;
};

function DayPill({ day, number, isToday, selected, meals, slots, onPress }: DayPillProps) {
  const { colors, type, fonts } = useTheme();
  const reduced = useReduceMotion();
  const p = useSharedValue(selected ? 1 : 0);

  useEffect(() => {
    p.value = withSpring(selected ? 1 : 0, springFor(reduced, 'spatialFast'));
  }, [selected, reduced, p]);

  const bg = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(p.value, [0, 1], [colors.surfaceContainerLowest, colors.primary]),
    transform: reduced ? [] : [{ translateY: -2 * p.value }],
  }));

  const ink = selected ? colors.onPrimary : colors.onSurface;
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={`${isToday ? 'Aujourd’hui, ' : ''}${day.long} ${number}, ${meals} repas sur ${slots}`}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={styles.cell}
    >
      <Animated.View style={[styles.pill, { height: HEIGHT, borderRadius: 14, borderColor: colors.outline }, bg]}>
        <Text maxFontSizeMultiplier={COMPACT_SCALE} style={[type.labelSmall, { color: isToday && !selected ? colors.tertiary : ink }]}>{day.short}</Text>
        <Text maxFontSizeMultiplier={COMPACT_SCALE} style={[styles.number, { color: ink, fontFamily: fonts.bodyBold }]}>{number}</Text>
        <View style={styles.dots}>
          {Array.from({ length: slots }, (_, j) => (
            <View
              key={j}
              style={[
                styles.dot,
                j < meals
                  ? { backgroundColor: selected ? colors.peche : colors.onSurface }
                  : { borderWidth: 1, borderColor: selected ? colors.onPrimary : colors.outline },
              ]}
            />
          ))}
        </View>
      </Animated.View>
      {isToday ? <View style={[styles.today, { backgroundColor: colors.orange, borderColor: colors.outline }]} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6 },
  cell: { flex: 1, minWidth: 0 },
  pill: { alignItems: 'center', justifyContent: 'center', gap: 2, borderWidth: 1.5 },
  number: { fontSize: 18, lineHeight: 22 },
  dots: { flexDirection: 'row', gap: 2 },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2 },
  today: { position: 'absolute', top: -5, right: -3, width: 12, height: 12, borderRadius: 6, borderWidth: 1.5 },
});
