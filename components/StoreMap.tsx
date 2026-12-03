import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { useTheme } from '../ThemeProvider';
import { NearStore } from '../data/model';
import { distance } from '../features/format';
import { ExpressiveShape } from './ui/ExpressiveShape';
import { IconButton } from './ui/IconButton';
import { COMPACT_SCALE } from './ui/TopAppBar';

const HEIGHT = 224;
const DOT = 18;
const HALO = 44;

type Props = {
  stores: NearStore[];
  mine: (brand: string) => boolean;
  selected: string | null;
  onSelect: (id: string) => void;
  onLocate: () => void;
};

// Carte illustrée de Magasins proches (maquette 11) : pas une vraie carte, des pâtés de maisons dessinés et les
// magasins placés selon leur direction et leur distance (le bord est à 4 km). Au centre : le point de recherche.
export function StoreMap({ stores, mine, selected, onSelect, onLocate }: Props) {
  const { colors, shape, elevation, fonts } = useTheme();
  const block = colors.surfaceContainerLow;
  const road = colors.surfaceContainerLowest;
  return (
    <View style={[styles.map, { height: HEIGHT, borderRadius: shape.xl, backgroundColor: colors.surfaceContainerHigh }]}>
      <Svg viewBox="0 0 100 100" preserveAspectRatio="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Rect x={4} y={6} width={22} height={20} rx={3} fill={block} />
        <Rect x={38} y={8} width={26} height={14} rx={3} fill={block} />
        <Rect x={70} y={42} width={24} height={18} rx={3} fill={block} />
        <Rect x={30} y={66} width={22} height={22} rx={3} fill={block} />
        <Rect x={64} y={66} width={16} height={12} rx={4} fill={colors.primaryContainer} />
        <Rect x={6} y={44} width={14} height={14} rx={4} fill={colors.primaryContainer} />
        <Path d="M0 52 L100 46" stroke={road} strokeWidth={5} fill="none" />
        <Path d="M46 0 L54 100" stroke={road} strokeWidth={5} fill="none" />
        <Path d="M0 30 L100 22" stroke={road} strokeWidth={2} fill="none" />
        <Path d="M0 80 L100 72" stroke={road} strokeWidth={2} fill="none" />
        <Path d="M24 0 L18 100" stroke={road} strokeWidth={2} fill="none" />
        <Path d="M78 0 L84 100" stroke={road} strokeWidth={2} fill="none" />
      </Svg>
      <View pointerEvents="none" style={[styles.center, { width: HALO, height: HALO, marginLeft: -HALO / 2, marginTop: -HALO / 2, borderRadius: shape.full, backgroundColor: colors.primaryContainer, opacity: 0.7 }]} />
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel="Point de recherche"
        style={[styles.center, { width: DOT, height: DOT, marginLeft: -DOT / 2, marginTop: -DOT / 2, borderRadius: shape.full, borderWidth: 3, borderColor: colors.surfaceContainerLowest, backgroundColor: colors.primary }]}
      />
      {stores.map((s) => {
        const isSelected = s.id === selected;
        const isMine = mine(s.brand);
        const size = isSelected ? 52 : isMine ? 40 : 36;
        const letter = s.name.charAt(0).toUpperCase();
        return (
          <Pressable
            key={s.id}
            accessibilityRole="button"
            accessibilityLabel={`${s.name}, ${distance(s.distance)}${isSelected ? ', sélectionné' : ''}`}
            onPress={() => onSelect(s.id)}
            hitSlop={4}
            style={[
              styles.pin,
              isSelected ? null : elevation.level2,
              {
                left: `${s.x}%`,
                top: `${s.y}%`,
                width: size,
                height: size,
                marginLeft: -size / 2,
                marginTop: -size,
                zIndex: isSelected ? 2 : 1,
                borderRadius: isSelected ? 0 : shape.md,
                backgroundColor: isSelected ? 'transparent' : isMine ? colors.primary : colors.surfaceContainerHighest,
              },
            ]}
          >
            {isSelected ? (
              <View style={StyleSheet.absoluteFill}>
                <ExpressiveShape name="sunny" size={size} tone="strong" spin={12} />
              </View>
            ) : null}
            <Text
              maxFontSizeMultiplier={COMPACT_SCALE}
              style={{ fontFamily: fonts.bodyBold, fontSize: isSelected ? 16 : 14, color: isSelected ? colors.onTertiary : isMine ? colors.onPrimary : colors.onSurfaceVariant }}
            >
              {letter}
            </Text>
          </Pressable>
        );
      })}
      <View style={styles.locate}>
        <IconButton icon="my-location" label="Me localiser" variant="filled" onPress={onLocate} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  map: { overflow: 'hidden' },
  center: { position: 'absolute', left: '50%', top: '50%' },
  pin: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  locate: { position: 'absolute', right: 12, bottom: 12 },
});
