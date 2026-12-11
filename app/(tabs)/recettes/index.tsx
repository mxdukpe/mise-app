import React, { useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTheme } from '../../../ThemeProvider';
import { Recipe } from '../../../data/model';
import { useCatalog } from '../../../features/catalog/CatalogProvider';
import { RecipePolaroid } from '../../../components/ui/RecipePolaroid';
import { ButtonGroup } from '../../../components/ui/ButtonGroup';
import { Chip } from '../../../components/ui/Chip';
import { DiscoverView } from '../../../components/recipes/DiscoverView';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Fab } from '../../../components/ui/Fab';
import { LoadingIndicator } from '../../../components/ui/LoadingIndicator';
import { SearchBar } from '../../../components/ui/SearchBar';
import { useSnackbarAnchor } from '../../../components/ui/Snackbar';
import { TopAppBar } from '../../../components/ui/TopAppBar';
import { OfflineBanner } from '../../../components/ui/OfflineBanner';
import { applyForced, retry, useForcedState } from '../../../features/dev/forcedState';
import { GridPaper } from '../../../components/ui/GridPaper';

const FILTERS: { id: string; label: string }[] = [
  { id: 'toutes', label: 'Toutes' },
  { id: 'rapide', label: 'Rapide' },
  { id: 'pas cher', label: 'Pas cher' },
  { id: 'batch', label: 'Batch' },
  { id: 'protéiné', label: 'Protéiné' },
  { id: 'léger', label: 'Léger' },
  { id: 'béninois', label: 'Béninois' },
  { id: 'mine', label: 'Ajoutées par moi' },
];

type Tab = 'mine' | 'discover';
const TABS: { value: Tab; label: string }[] = [
  { value: 'mine', label: 'Mes recettes' },
  { value: 'discover', label: 'Découvrir' },
];

// Recettes et Découvrir dans le même écran, avec une bascule sous le titre : plus de page à ouvrir puis à refermer.
export default function RecipesScreen() {
  const { colors, size, spacing } = useTheme();
  // La snackbar s'affiche au-dessus de la barre de navigation, comme dans le prototype.
  useSnackbarAnchor(size.navBar);
  const router = useRouter();
  const { status, reload, recipes: library, portionCost } = useCatalog();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('toutes');
  const [isExtended, setIsExtended] = useState(true);
  const [tab, setTab] = useState<Tab>('mine');

  // Le carnet vient de SQLite : chargement, erreur, vide (aucune recette) ou liste, suivie en direct.
  const state = applyForced(status === 'ready' ? (library.length ? 'success' : 'empty') : status, useForcedState());
  const isMine = (r: Recipe) => r.source === 'perso' || r.source === 'lien';

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return library.filter(
      (r) => (filter === 'toutes' || (filter === 'mine' ? isMine(r) : r.tags.includes(filter))) && (!q || r.name.toLowerCase().includes(q)),
    );
  }, [library, query, filter]);

  const hasList = state === 'success';
  const mine = library.filter(isMine).length;
  const shown = library;

  // Haut commun aux deux vues : titre, bascule Mes recettes / Découvrir, bandeau hors ligne.
  const top = (
    <View style={{ gap: spacing[4], paddingHorizontal: spacing[3] }}>
      {tab === 'mine' ? (
        <TopAppBar title="Mes recettes," accent="à piocher." subtitle={hasList ? `${shown.length} recettes${mine ? ` · ${mine} à toi` : ''}` : undefined} />
      ) : (
        <TopAppBar title="Découvrir," accent="de quoi piocher." subtitle="De vraies recettes, prêtes à ajouter" />
      )}
      <ButtonGroup label="Recettes" options={TABS} value={tab} onChange={setTab} />
      <OfflineBanner />
    </View>
  );

  const header = (
    <View style={{ gap: spacing[4], paddingBottom: spacing[4] }}>
      {top}
      <View style={{ gap: spacing[4], paddingHorizontal: spacing[3] }}>
        <SearchBar value={query} onChangeText={setQuery} placeholder="Pois chiches, pâtes, 15 min…" label="Rechercher une recette" />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          accessibilityLabel="Filtrer les recettes"
          style={{ marginHorizontal: -spacing[3], marginVertical: -spacing[2] }}
          contentContainerStyle={{ gap: spacing[2], paddingHorizontal: spacing[3], paddingVertical: spacing[2] }}
        >
          {FILTERS.map((f) => <Chip key={f.id} label={f.label} selected={filter === f.id} onPress={() => setFilter(f.id)} />)}
        </ScrollView>
      </View>
    </View>
  );

  let body: React.ReactNode;
  if (tab === 'discover') {
    body = <DiscoverView header={top} />;
  } else if (state === 'loading') {
    body = (
      <View>
        {header}
        <View style={[styles.loading, { paddingVertical: spacing[12] }]}>
          <LoadingIndicator label="Chargement des recettes" />
        </View>
      </View>
    );
  } else if (state === 'empty') {
    body = (
      <View>
        {header}
        <EmptyState
          title="Aucune recette pour l’instant"
          text="Ajoute ta première recette, ou trouves-en une dans Découvrir."
          action={{ label: 'Nouvelle recette', onPress: () => router.push('/recipe/nouvelle') }}
        />
      </View>
    );
  } else if (state === 'error') {
    body = (
      <View>
        {header}
        <EmptyState
          tone="error"
          title="Impossible de charger les recettes"
          text="Elles sont toujours enregistrées sur ton téléphone. Réessaie."
          action={{ label: 'Réessayer', icon: 'refresh', onPress: retry(reload) }}
        />
      </View>
    );
  } else {
    body = (
      <FlatList
        data={visible}
        keyExtractor={(r) => r.id}
        ListHeaderComponent={header}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingBottom: size.fab + spacing[8] }}
        numColumns={2}
        columnWrapperStyle={{ gap: spacing[4], paddingHorizontal: spacing[4] }}
        ItemSeparatorComponent={() => <View style={{ height: spacing[6] }} />}
        onScroll={(e) => {
          const y = e.nativeEvent.contentOffset.y;
          if (y > 24 && isExtended) {
            setIsExtended(false);
          } else if (y <= 24 && !isExtended) {
            setIsExtended(true);
          }
        }}
        scrollEventThrottle={16}
        ListEmptyComponent={
          <EmptyState
            title="Aucune recette ne correspond"
            text="Essaie un autre mot ou retire le filtre."
            action={{
              label: 'Tout afficher',
              icon: 'filter-list-off',
              onPress: () => {
                setQuery('');
                setFilter('toutes');
              },
            }}
          />
        }
        renderItem={({ item, index }) => (
          <RecipePolaroid recipe={item} cost={portionCost(item)} index={index} onPress={() => router.push(`/recipe/${item.id}`)} />
        )}
      />
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }} edges={['top']}>
      <GridPaper />
      {body}
      {hasList && tab === 'mine' ? (
        <Fab
          label="Nouvelle recette"
          icon="add"
          tucked={!isExtended}
          onPress={() => router.push('/recipe/nouvelle')}
          style={{ right: spacing[4], bottom: spacing[4] }}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  loading: { alignItems: 'center' },
  banner: { flexDirection: 'row', alignItems: 'flex-start' },
  bannerText: { flex: 1 },
});
