import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../../../ThemeProvider';
import { Recipe } from '../../../data/model';
import { euro } from '../../../features/format';
import { discoverService } from '../../../services/discover';
import { useCatalog } from '../../../features/catalog/CatalogProvider';
import { Button } from '../../../components/ui/Button';
import { Chip } from '../../../components/ui/Chip';
import { RecipePolaroid } from '../../../components/ui/RecipePolaroid';
import { RecipeThumb } from '../../../components/ui/RecipeThumb';
import { SearchBar } from '../../../components/ui/SearchBar';
import { TITLE_SCALE, TopAppBar } from '../../../components/ui/TopAppBar';
import { EmptyState } from '../../../components/ui/EmptyState';
import { LoadingIndicator } from '../../../components/ui/LoadingIndicator';
import { OfflineBanner } from '../../../components/ui/OfflineBanner';
import { applyForced, retry, useForcedState } from '../../../features/dev/forcedState';
import { GridPaper } from '../../../components/ui/GridPaper';

const CHEAP = 2; // « Moins de 2 € » la portion
const QUICK = 30; // « Moins de 30 min »

// Version de transition (lot 0) : idées servies par services/discover.ts (exemples du prototype en attendant l'API).
// La mise en page fidèle à 15, avec la recherche validée au clavier et son chargement, arrive au lot 2.
export default function DecouvrirScreen() {
  const { colors, type, shape, spacing, elevation } = useTheme();
  const router = useRouter();
  const { inLibrary, saveRecipe, showIdeas, portionCost, ingredients, addIngredients } = useCatalog();
  // Ingrédients du téléphone, lus au moment de la recherche sans la relancer à chaque ajout.
  const known = useRef(ingredients);
  useEffect(() => {
    known.current = ingredients;
  }, [ingredients]);
  const [day] = useState(() => Math.floor(Date.now() / 86_400_000));
  const [ideas, setIdeas] = useState<Recipe[]>([]);
  // Résultat de la dernière recherche : rien encore (chargement), prêt ou en erreur. Pendant une nouvelle recherche,
  // les idées précédentes restent affichées.
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);

  const [query, setQuery] = useState('');
  const [cheap, setCheap] = useState(true);
  const [vege, setVege] = useState(false);
  const [quick, setQuick] = useState(false);

  useEffect(() => {
    let active = true;
    discoverService
      .search(query)
      .then(async ({ recipes: found, ingredients: extra }) => {
        // Ingrédients que le téléphone n'a pas encore (lardons, semoule…) : ajoutés avant d'afficher les coûts.
        const missing = Object.fromEntries(Object.entries(extra).filter(([id]) => !known.current[id]));
        if (Object.keys(missing).length) await addIngredients(missing);
        if (!active) return;
        setIdeas(found);
        showIdeas(found); // pour ouvrir leur fiche
        setStatus('ready');
      })
      .catch(() => active && setStatus('error'));
    return () => {
      active = false;
    };
  }, [query, showIdeas, attempt, addIngredients]);

  const list = useMemo(
    () => ideas.filter((r) => (!cheap || portionCost(r) < CHEAP) && (!vege || r.tags.includes('végé')) && (!quick || r.time < QUICK)),
    [ideas, cheap, vege, quick, portionCost],
  );
  // Contenu, chargement, aucun résultat ou erreur (l'état peut être forcé en développement, pour les captures).
  const view = applyForced(status === 'ready' ? (list.length ? 'ready' : 'empty') : status, useForcedState());
  // « Idée du jour » : une recette différente chaque jour, parmi celles qui passent les filtres.
  const featured = list.find((r) => r.featured) ?? (query ? undefined : list[day % Math.max(1, list.length)]);
  const rest = list.filter((r) => r !== featured);

  const handleImport = (recipe: Recipe) => {
    saveRecipe({ ...recipe, source: 'decouvrir' });
    AccessibilityInfo.announceForAccessibility(`${recipe.name} est dans tes recettes`);
  };

  return (
    <SafeAreaView edges={['top']} style={[styles.container, { backgroundColor: colors.surface }]}>
      <GridPaper />
      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing[3], paddingBottom: spacing[8], gap: spacing[4] }}>
        <TopAppBar
          title="Découvrir,"
          accent="de quoi piocher."
          subtitle="De vraies recettes, prêtes à ajouter"
          onBack={() => router.back()}
        />
        <OfflineBanner />
        <SearchBar value={query} onChangeText={setQuery} placeholder="Un ingrédient, un plat…" label="Rechercher parmi les idées" />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          accessibilityLabel="Filtrer les idées"
          contentContainerStyle={{ gap: spacing[2] }}
        >
          <Chip label="Moins de 2 €" selected={cheap} onPress={() => setCheap(!cheap)} />
          <Chip label="Végé" selected={vege} onPress={() => setVege(!vege)} />
          <Chip label="Moins de 30 min" selected={quick} onPress={() => setQuick(!quick)} />
        </ScrollView>

        {view === 'ready' && featured ? (
          <View style={[styles.featured, elevation.level2, { backgroundColor: colors.secondaryContainer, borderColor: colors.outline, borderRadius: shape.lgPlus, padding: spacing[3], gap: spacing[3] }]}>
            <View style={[styles.polaroid, { borderColor: colors.outlineVariant, backgroundColor: colors.surfaceContainerLowest }]}>
              <RecipeThumb recipe={featured} width={104} height={104} radius={3} />
            </View>
            <View style={{ flex: 1, gap: spacing[1] }}>
              <Text style={[type.labelMedium, { color: INK, textTransform: 'uppercase' }]}>Idée du jour</Text>
              <Text accessibilityRole="header" maxFontSizeMultiplier={TITLE_SCALE} style={[type.headlineSmall, { color: INK }]}>
                {featured.name}
              </Text>
              <Text style={[type.monoSmall, { color: INK }]}>
                {featured.time} min · ≈ {euro(portionCost(featured))} / portion
              </Text>
              <View style={[styles.row, { gap: spacing[2], marginTop: spacing[1], flexWrap: 'wrap' }]}>
                {inLibrary(featured.id) ? (
                  <View style={[styles.row, { gap: spacing[1], minHeight: spacing[8] }]}>
                    <MaterialIcons name="check" size={18} color={INK} />
                    <Text style={[type.labelLarge, { color: INK }]}>Dans tes recettes</Text>
                  </View>
                ) : (
                  <Button label="Ajouter" icon="add" onPress={() => handleImport(featured)} />
                )}
                <Button label="Voir" variant="text" onPress={() => router.push(`/recipe/${featured.id}`)} />
              </View>
            </View>
          </View>
        ) : null}

        {view === 'loading' ? (
          <View style={[styles.centerBox, { paddingVertical: spacing[12] }]}>
            <LoadingIndicator label="Recherche des idées" />
          </View>
        ) : view === 'error' ? (
          <EmptyState
            tone="error"
            title="Impossible de charger les recettes"
            text="Découvrir a besoin d’internet. Tes recettes, elles, marchent hors ligne."
            action={{ label: 'Réessayer', icon: 'refresh', onPress: retry(() => {
              setStatus('loading');
              setAttempt((n) => n + 1);
            }) }}
          />
        ) : view === 'empty' ? (
          <EmptyState
            title="Rien trouvé"
            text="Essaie un ingrédient que tu as déjà, ou retire un filtre."
            action={{
              label: 'Tout afficher',
              icon: 'filter-list-off',
              onPress: () => {
                setQuery('');
                setCheap(false);
                setVege(false);
                setQuick(false);
              },
            }}
          />
        ) : (
          <View style={[styles.grid, { rowGap: spacing[6], columnGap: spacing[4], paddingTop: spacing[2] }]}>
            {rest.map((r, i) => (
              <View key={r.id} style={styles.cell}>
                <RecipePolaroid recipe={r} cost={portionCost(r)} index={i} onPress={() => router.push(`/recipe/${r.id}`)} />
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const INK = '#1A1714'; // texte sur la carte pêche, en clair comme en sombre

const styles = StyleSheet.create({
  container: { flex: 1 },
  featured: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5 },
  polaroid: { padding: 5, borderWidth: 1, borderRadius: 6, transform: [{ rotate: '-3deg' }] },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '47%', flexGrow: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  centerBox: { alignItems: 'center' },
});
