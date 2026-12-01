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
  slots: number; // créneaux par jour (1 ou 2)
};

const HEIGHT = 76;
const DOT = 6;

// Barre des 7 jours (05) : pilules avec le jour, sa date et un point par créneau, plein s'il a un repas.
// Le jour choisi passe en tertiary ; aujourd'hui garde son surtitre tertiary quand il n'est pas choisi.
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
  const { colors, type, shape, elevation } = useTheme();
  const reduced = useReduceMotion();
  const p = useSharedValue(selected ? 1 : 0);

  useEffect(() => {
    p.value = withSpring(selected ? 1 : 0, springFor(reduced, 'spatialFast'));
  }, [selected, reduced, p]);

  const bg = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(p.value, [0, 1], [colors.surfaceContainerHigh, colors.tertiary]),
    shadowOpacity: elevation.level2.shadowOpacity * p.value,
    transform: reduced ? [] : [{ scale: 1 + 0.04 * p.value }],
  }));

  const ink = selected ? colors.onTertiary : colors.onSurface;
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={`${isToday ? 'Aujourd’hui, ' : ''}${day.long} ${number}, ${meals} repas sur ${slots}`}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={styles.cell}
    >
      <Animated.View style={[styles.pill, elevation.level2, { height: HEIGHT, borderRadius: shape.full }, bg]}>
        <Text maxFontSizeMultiplier={COMPACT_SCALE} style={[type.labelSmall, { color: isToday && !selected ? colors.tertiary : ink }]}>{day.short}</Text>
        <Text maxFontSizeMultiplier={COMPACT_SCALE} style={[type.headlineSmall, styles.number, { color: ink }]}>{number}</Text>
        <View style={styles.dots}>
          {Array.from({ length: slots }, (_, j) => (
            <View
              key={j}
              style={[
                styles.dot,
                { borderRadius: shape.full },
                j < meals
                  ? { backgroundColor: selected ? colors.onTertiary : colors.primary }
                  : { borderWidth: 1.5, borderColor: selected ? colors.onTertiary : colors.outline },
              ]}
            />
          ))}
        </View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6 },
  cell: { flex: 1, minWidth: 0 },
  pill: { alignItems: 'center', justifyContent: 'center', gap: 2 },
  // Date du jour en Fraunces 20/24, comme le prototype (entre titleLarge et headlineSmall).
  number: { fontSize: 20, lineHeight: 24 },
  dots: { flexDirection: 'row', gap: 3 },
  dot: { width: DOT, height: DOT },
});
