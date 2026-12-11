import React, { useState } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../../ThemeProvider';

const TOOTH = 7; // demi-largeur d'une dent du bord dentelé

// Ticket de caisse : feuille blanche dont le bas est découpé en dents de scie. Le contenu se met dedans.
export function Receipt({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const { colors, spacing } = useTheme();
  const [width, setWidth] = useState(0);
  let d = `M0 0 L${width} 0 L${width} 0`;
  if (width > 0) {
    d = `M0 0 L${width} 0`;
    let x = width;
    let up = true;
    while (x > 0) {
      x = Math.max(0, x - TOOTH);
      d += ` L${x} ${up ? TOOTH : 0}`;
      up = !up;
    }
    d += ' Z';
  }
  return (
    <View style={style} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View style={{ backgroundColor: colors.surfaceContainerLowest, padding: spacing[4], paddingBottom: spacing[3], gap: spacing[1] }}>{children}</View>
      <Svg width="100%" height={TOOTH} aria-hidden style={styles.edge}>
        <Path d={d} fill={colors.surfaceContainerLowest} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({ edge: { marginTop: -0.5 } });
