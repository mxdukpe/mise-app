import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { useTheme } from '../../ThemeProvider';
import { IconName, springFor, useReduceMotion } from './motion';

export type NavigationItem = { name: string; label: string; icon: IconName };

type Props = BottomTabBarProps & { items: NavigationItem[] };

// Dock du carnet branché sur les onglets d'Expo Router : une capsule encre centrée en bas ; l'onglet actif est une
// pilule pêche avec son nom, les autres n'ont que leur icône (nom lu par VoiceOver). Pastille orange pour `tabBarBadge`.
export function NavigationBar({ state, descriptors, emitter, navigateToTab, insets, items }: Props) {
  const { colors, size, spacing } = useTheme();
  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, spacing[3]), paddingTop: spacing[2], backgroundColor: colors.surface }]}>
    <View
      accessibilityRole="tablist"
      style={[styles.bar, { height: size.navBar - 4, backgroundColor: colors.inverseSurface, gap: spacing[1], paddingHorizontal: spacing[2] }]}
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
    </View>
  );
}

type ItemProps = { item: NavigationItem; focused: boolean; badge?: number | string; onPress: () => void; onLongPress: () => void };

function NavItem({ item, focused, badge, onPress, onLongPress }: ItemProps) {
  const { colors, type, size, spacing, fonts } = useTheme();
  const reduced = useReduceMotion();
  const active = useSharedValue(focused ? 1 : 0);
  useEffect(() => {
    active.value = withSpring(focused ? 1 : 0, springFor(reduced, 'spatialFast'));
  }, [focused, reduced, active]);
  const pop = useAnimatedStyle(() => ({ transform: reduced ? [] : [{ scale: 0.9 + 0.1 * active.value }] }));
  const spokenBadge = badge !== undefined ? `, ${badge} ${Number(badge) > 1 ? 'articles restants' : 'article restant'}` : '';

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={`${item.label}${spokenBadge}`}
      accessibilityState={{ selected: focused }}
      onPress={onPress}
      onLongPress={onLongPress}
      style={[styles.item, { minWidth: size.tapMin, minHeight: size.tapMin }]}
    >
      {focused ? (
        <Animated.View style={[styles.pill, { gap: spacing[1], paddingHorizontal: spacing[3], backgroundColor: colors.peche }, pop]}>
          <MaterialIcons name={item.icon} size={20} color={INK} />
          <Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={[type.labelLarge, { color: INK, fontFamily: fonts.bodyBold }]}>
            {item.label}
          </Text>
        </Animated.View>
      ) : (
        <View style={[styles.center, { width: size.tapMin, height: size.tapMin }]}>
          <MaterialIcons name={item.icon} size={24} color={colors.inverseOnSurface} />
          {badge !== undefined ? <Badge value={badge} /> : null}
        </View>
      )}
    </Pressable>
  );
}

const INK = '#1A1714'; // texte et icône sur la pilule pêche, en clair comme en sombre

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
    <Animated.View style={[styles.badge, { borderRadius: shape.full, backgroundColor: colors.orange }, style]}>
      <Text maxFontSizeMultiplier={1} style={[type.labelSmall, styles.badgeText, { color: INK }]}>
        {value}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  bar: { flexDirection: 'row', alignItems: 'center', borderRadius: 999, maxWidth: '100%' },
  item: { alignItems: 'center', justifyContent: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', height: 44, borderRadius: 22 },
  center: { alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: 2, right: 0, minWidth: 18, height: 18, paddingHorizontal: 4, justifyContent: 'center' },
  badgeText: { textAlign: 'center', letterSpacing: 0 },
});
