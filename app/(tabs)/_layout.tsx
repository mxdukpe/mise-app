import React from 'react';
import { Tabs } from 'expo-router';
import { usePlanning } from '../../features/planning/planningStore';
import { NavigationBar, NavigationItem } from '../../components/ui/NavigationBar';
import { useSnackbarAnchor } from '../../components/ui/Snackbar';
import { size } from '../../theme';

const TABS: NavigationItem[] = [
  { name: 'semaine', label: 'Semaine', icon: 'calendar-month' },
  { name: 'recettes', label: 'Recettes', icon: 'menu-book' },
  { name: 'courses', label: 'Courses', icon: 'shopping-basket' },
  { name: 'bilan', label: 'Bilan', icon: 'insights' },
];

// L'app s'ouvre sur Semaine, comme le prototype.
export const unstable_settings = { anchor: 'semaine' };

export default function TabsLayout() {
  const { remaining } = usePlanning();
  // Dans les onglets, la snackbar s'affiche au-dessus de la barre de navigation, comme dans le prototype.
  useSnackbarAnchor(size.navBar);
  return (
    <Tabs backBehavior="initialRoute" screenOptions={{ headerShown: false }} tabBar={(props) => <NavigationBar {...props} items={TABS} />}>
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          // Pastille de Courses : le nombre d'articles pas encore dans le panier.
          options={{ title: t.label, tabBarBadge: t.name === 'courses' && remaining > 0 ? remaining : undefined }}
        />
      ))}
    </Tabs>
  );
}
