import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, Path, Pattern, Rect } from 'react-native-svg';
import { useTheme } from '../../ThemeProvider';

const CELL = 22; // carreaux de 22 points, comme un cahier

// Fond papier quadrillé du carnet, derrière le contenu d'un écran (à placer en premier enfant, il ne capte aucun appui).
export function GridPaper() {
  const { colors } = useTheme();
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id="carreaux" width={CELL} height={CELL} patternUnits="userSpaceOnUse">
            <Path d={`M ${CELL} 0 L 0 0 0 ${CELL}`} fill="none" stroke={colors.grid} strokeWidth={1} />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#carreaux)" />
      </Svg>
    </View>
  );
}
