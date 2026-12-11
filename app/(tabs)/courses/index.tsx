// Courses (maquettes 09 et 10) : liste calculée depuis le planning, rangée dans l'ordre des rayons du magasin courant.
// Comparer Aldi et Auchan = changer de magasin dans le groupe de boutons : le total se recalcule.
import React, { useState } from 'react';
import { ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '../../../ThemeProvider';
import { ESTIMATED_FROM, IngredientId, STORES, StoreId, isEstimated } from '../../../data/model';
import { useCatalog } from '../../../features/catalog/CatalogProvider';
import { euro } from '../../../features/format';
import { useSettings } from '../../../features/settings/SettingsProvider';
import { usePlanning } from '../../../features/planning/planningStore';
import { shoppingText } from '../../../features/planning/shopping';
import { fromWeekKey, shortDate } from '../../../features/planning/week';
import { ButtonGroup } from '../../../components/ui/ButtonGroup';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ListGroup } from '../../../components/ui/ListGroup';
import { LoadingIndicator } from '../../../components/ui/LoadingIndicator';
import { ShoppingItem } from '../../../components/ui/ShoppingItem';
import { useSnackbarAnchor } from '../../../components/ui/Snackbar';
import { BODY_SCALE, TITLE_SCALE, TopAppBar } from '../../../components/ui/TopAppBar';
import { WavyProgress } from '../../../components/ui/WavyProgress';
import { Receipt } from '../../../components/ui/Receipt';
import { useCountUp } from '../../../components/ui/motion';
import { PriceSheet } from '../../../components/sheets/PriceSheet';
import { OfflineBanner } from '../../../components/ui/OfflineBanner';
import { applyForced, retry, useForcedState } from '../../../features/dev/forcedState';
import { GridPaper } from '../../../components/ui/GridPaper';

export default function CoursesScreen() {
  const { colors, type, spacing, size } = useTheme();
  // La snackbar s'affiche au-dessus de la barre de navigation, comme dans le prototype.
  useSnackbarAnchor(size.navBar);
  const router = useRouter();
  const { status, reload, currentWeek, period, periodLabel, shopping, checked, toggleCheck } = usePlanning();
  const { settings, update } = useSettings();
  const { store } = useCatalog();
  const [editing, setEditing] = useState<IngredientId | null>(null);
  const [flash, setFlash] = useState<{ id: IngredientId; n: number } | null>(null);
  const total = useCountUp(shopping.total);

  const items = shopping.items;
  const done = items.filter((i) => checked[i.ingredientId]).length;
  const myStores = (settings?.stores ?? []) as StoreId[];
  // La liste couvre la semaine en cours, ou tout le mois pour qui fait ses courses au mois.
  const overline = period === 'month' ? `Liste du mois de ${periodLabel}` : `Semaine du ${shortDate(fromWeekKey(currentWeek))}`;

  // Fermer la feuille de partage n'est pas une erreur : rien à signaler.
  const share = () => Share.share({ message: shoppingText(shopping, STORES[store], euro) }).catch(() => {});

  // Contenu, chargement, vide ou erreur (l'état peut être forcé en développement, pour les captures).
  const view = applyForced(status === 'ready' ? (items.length ? 'ready' : 'empty') : status, useForcedState());

  let body: React.ReactNode;
  if (view === 'loading') {
    body = (
      <View style={[styles.center, { paddingVertical: spacing[12] }]}>
        <LoadingIndicator label="Calcul de la liste" />
      </View>
    );
  } else if (view === 'error') {
    body = (
      <EmptyState
        tone="error"
        title="Impossible d’afficher ta liste"
        text="Ton planning est toujours enregistré sur ton téléphone. Réessaie."
        action={{ label: 'Réessayer', icon: 'refresh', onPress: retry(reload) }}
      />
    );
  } else if (view === 'empty') {
    body = (
      <EmptyState
        title="Ta liste est vide"
        text="Planifie quelques repas : la liste se remplit toute seule, rayon par rayon."
        action={{ label: period === 'month' ? 'Planifier mon mois' : 'Planifier ma semaine', icon: 'calendar-month', onPress: () => router.navigate('/semaine') }}
      />
    );
  } else {
    body = (
      <>
        {myStores.length > 1 ? (
          <ButtonGroup
            label="Magasin"
            options={myStores.map((id) => ({ value: id, label: STORES[id] }))}
            value={store}
            onChange={(currentStore) => update((s) => ({ ...s, currentStore }))}
          />
        ) : null}
        <Receipt>
          <View style={styles.between}>
            <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.mono, { color: colors.onSurface }]}>TOTAL · {STORES[store].toUpperCase()}</Text>
            <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.mono, styles.num, { color: colors.onSurfaceVariant }]}>
              {done}/{items.length} au panier
            </Text>
          </View>
          <View style={[styles.dash, { borderColor: colors.outline, marginVertical: spacing[1] }]} />
          <Text maxFontSizeMultiplier={TITLE_SCALE} style={[type.displaySmall, styles.num, { color: colors.onSurface }]}>{euro(total)}</Text>
          <WavyProgress value={done / items.length} label="Articles dans le panier" />
          {isEstimated(store) ? (
            <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.monoSmall, { color: colors.onSurfaceVariant }]}>
              Prix estimés d’après {STORES[ESTIMATED_FROM[store]!]} : corrige-les en rayon, Mise s’en souviendra.
            </Text>
          ) : null}
        </Receipt>
        {shopping.groups.map((group) => (
          <View key={group.aisle} style={{ gap: spacing[2] }}>
            <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.labelMedium, styles.upper, { color: colors.onSurfaceVariant, paddingHorizontal: spacing[1] }]}>
              {group.label} · {group.items.length}
            </Text>
            <ListGroup>
              {group.items.map((item) => (
                <ShoppingItem
                  key={item.ingredientId}
                  name={item.name}
                  qty={item.qty}
                  price={item.price}
                  checked={!!checked[item.ingredientId]}
                  edited={item.edited}
                  flash={flash?.id === item.ingredientId ? flash.n : undefined}
                  onToggle={() => toggleCheck(item.ingredientId)}
                  onEditPrice={() => setEditing(item.ingredientId)}
                />
              ))}
            </ListGroup>
          </View>
        ))}
      </>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={[styles.flex, { backgroundColor: colors.surface }]}>
      <GridPaper />
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: spacing[3], paddingBottom: spacing[8], gap: spacing[4] }}>
        <TopAppBar
          overline={overline}
          title="Courses,"
          accent="rayon par rayon."
          actions={[
            { icon: 'near-me', label: 'Magasins proches', onPress: () => router.push('/courses/magasins') },
            ...(view === 'ready' ? [{ icon: 'ios-share' as const, label: 'Partager la liste', onPress: share }] : []),
          ]}
        />
        <OfflineBanner />
        {body}
      </ScrollView>
      <PriceSheet ingredientId={editing} onClose={() => setEditing(null)} onApplied={(id) => setFlash({ id, n: (flash?.n ?? 0) + 1 })} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  dash: { borderTopWidth: 1.5, borderStyle: 'dashed', height: 0 },
  flex: { flex: 1 },
  center: { alignItems: 'center' },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap' },
  num: { fontVariant: ['tabular-nums'] },
  upper: { textTransform: 'uppercase' },
});
