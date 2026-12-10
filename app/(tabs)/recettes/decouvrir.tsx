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
import { ExpressiveShape } from '../../../components/ui/ExpressiveShape';
import { RecipeCard } from '../../../components/ui/RecipeCard';
import { SearchBar } from '../../../components/ui/SearchBar';
import { TITLE_SCALE, TopAppBar } from '../../../components/ui/TopAppBar';
import { EmptyState } from '../../../components/ui/EmptyState';
import { LoadingIndicator } from '../../../components/ui/LoadingIndicator';
import { OfflineBanner } from '../../../components/ui/OfflineBanner';
import { applyForced, retry, useForcedState } from '../../../features/dev/forcedState';

const CLOVER = 150;
const CHEAP = 2; // « Moins de 2 € » la portion
const QUICK = 30; // « Moins de 30 min »

// Version de transition (lot 0) : idées servies par services/discover.ts (exemples du prototype en attendant l'API).
// La mise en page fidèle à 15, avec la recherche validée au clavier et son chargement, arrive au lot 2.
export default function DecouvrirScreen() {
  const { colors, type, shape, spacing } = useTheme();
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
      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing[3], paddingBottom: spacing[8], gap: spacing[4] }}>
        <TopAppBar
          title="Découvrir"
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
          <View style={[styles.featured, { backgroundColor: colors.secondaryContainer, borderRadius: shape.xl, padding: spacing[5], gap: spacing[2] }]}>
            <View style={styles.clover} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <ExpressiveShape name="clover" size={CLOVER} color={colors.secondary} />
            </View>
            <Text style={[type.labelMedium, { color: colors.onSecondaryContainer, textTransform: 'uppercase' }]}>Idée du jour</Text>
            <Text accessibilityRole="header" maxFontSizeMultiplier={TITLE_SCALE} style={[type.headlineMedium, styles.featuredTitle, { color: colors.onSecondaryContainer }]}>
              {featured.name}
            </Text>
            <Text style={[type.bodyMedium, { color: colors.onSecondaryContainer }]}>
              {featured.time} min · {featured.servings} pers. · ≈ {euro(portionCost(featured))} / portion
            </Text>
            <View style={[styles.row, { gap: spacing[2], marginTop: spacing[1] }]}>
              {inLibrary(featured.id) ? (
                <View style={[styles.row, { gap: spacing[1], minHeight: spacing[8] }]}>
                  <MaterialIcons name="check" size={18} color={colors.onSecondaryContainer} />
                  <Text style={[type.labelLarge, { color: colors.onSecondaryContainer }]}>Dans tes recettes</Text>
                </View>
              ) : (
                <Button
                  label="Ajouter à mes recettes"
                  icon="add"
                  onPress={() => handleImport(featured)}
                />
              )}
              <Button label="Voir" variant="text" onPress={() => router.push(`/recipe/${featured.id}`)} />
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
          <View style={{ gap: spacing[2] }}>
            {rest.map((r, i) => (
              <RecipeCard key={r.id} recipe={r} cost={portionCost(r)} index={i} onPress={() => router.push(`/recipe/${r.id}`)} />
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  featured: { overflow: 'hidden' },
  featuredTitle: { maxWidth: 220 },
  clover: { position: 'absolute', right: -24, top: -20 },
  row: { flexDirection: 'row', alignItems: 'center' },
  centerBox: { alignItems: 'center' },
});
