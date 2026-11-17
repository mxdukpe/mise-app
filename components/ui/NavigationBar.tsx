import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { useTheme } from '../../ThemeProvider';
import { IconName, springFor, useReduceMotion } from './motion';

export type NavigationItem = { name: string; label: string; icon: IconName };

type Props = BottomTabBarProps & { items: NavigationItem[] };

// Barre de navigation (mi-nav) branchée sur les onglets d'Expo Router : 64 + zone de sécurité, surfaceContainer,
// indicateur pilule secondaryContainer de 56 × 32 qui s'élargit en ressort, pastille error pour `tabBarBadge`.
export function NavigationBar({ state, descriptors, emitter, navigateToTab, insets, items }: Props) {
  const { colors, size } = useTheme();
  return (
    <View
      accessibilityRole="tablist"
      style={[styles.bar, { height: size.navBar + insets.bottom, paddingBottom: insets.bottom, backgroundColor: colors.surfaceContainer }]}
    >
      {state.routes.map((route, index) => {
        const item = items.find((i) => i.name === route.name);
        if (!item) return null;
        const focused = index === state.index;
        const badge = descriptors[route.key].options.tabBarBadge;
        return (
          <NavItem
            key={route.key}
            item={item}
            focused={focused}
            badge={badge}
            onPress={() => {
              // Même contrat que la barre par défaut : l'onglet actif peut intercepter l'appui (retour en haut de pile).
              const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) navigateToTab(route.key);
            }}
            onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
          />
        );
      })}
    </View>
  );
}

type ItemProps = { item: NavigationItem; focused: boolean; badge?: number | string; onPress: () => void; onLongPress: () => void };

function NavItem({ item, focused, badge, onPress, onLongPress }: ItemProps) {
  const { colors, type, shape, size, spacing } = useTheme();
  const reduced = useReduceMotion();
  const active = useSharedValue(focused ? 1 : 0);
  useEffect(() => {
    active.value = withSpring(focused ? 1 : 0, springFor(reduced, 'spatialFast'));
  }, [focused, reduced, active]);
  const indicator = useAnimatedStyle(() => ({
    opacity: active.value,
    transform: reduced ? [] : [{ scaleX: 0.4 + 0.6 * active.value }],
  }));
  const fg = focused ? colors.onSecondaryContainer : colors.onSurfaceVariant;
  const spokenBadge = badge !== undefined ? `, ${badge} ${Number(badge) > 1 ? 'articles restants' : 'article restant'}` : '';

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={`${item.label}${spokenBadge}`}
      accessibilityState={{ selected: focused }}
      onPress={onPress}
      onLongPress={onLongPress}
      style={[styles.item, { gap: spacing[1], minHeight: size.tapMin }]}
    >
      <View style={[styles.center, { width: size.navIndicatorW, height: size.navIndicatorH }]}>
        <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: shape.full, backgroundColor: colors.secondaryContainer }, indicator]} />
        <MaterialIcons name={item.icon} size={24} color={fg} />
        {badge !== undefined ? <Badge value={badge} /> : null}
      </View>
      <Text maxFontSizeMultiplier={1.3} style={[type.labelMedium, styles.label, { color: focused ? colors.onSurface : colors.onSurfaceVariant }]}>
        {item.label}
      </Text>
    </Pressable>
  );
}

// Pastille du nombre d'articles : elle apparaît en ressort (fondu en mouvement réduit).
function Badge({ value }: { value: number | string }) {
  const { colors, type, shape } = useTheme();
  const reduced = useReduceMotion();
  const pop = useSharedValue(0);
  useEffect(() => {
    pop.value = withSpring(1, springFor(reduced, 'spatialFast'));
  }, [pop, reduced]);
  const style = useAnimatedStyle(() => (reduced ? { opacity: pop.value } : { transform: [{ scale: pop.value }] }));
  return (
    <Animated.View style={[styles.badge, { borderRadius: shape.full, backgroundColor: colors.error }, style]}>
      <Text maxFontSizeMultiplier={1} style={[type.labelSmall, styles.badgeText, { color: colors.onError }]}>
        {value}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row' },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  label: { letterSpacing: 0.24 },
  badge: { position: 'absolute', top: -2, left: 32, minWidth: 16, height: 16, paddingHorizontal: 4, justifyContent: 'center' },
  badgeText: { textAlign: 'center', letterSpacing: 0 },
});
