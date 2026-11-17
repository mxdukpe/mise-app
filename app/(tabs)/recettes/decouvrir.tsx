import React, { useEffect, useMemo, useState } from 'react';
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

const CLOVER = 150;
const CHEAP = 2; // « Moins de 2 € » la portion
const QUICK = 30; // « Moins de 30 min »

// Version de transition (lot 0) : idées servies par services/discover.ts (exemples du prototype en attendant l'API).
// La mise en page fidèle à 15, avec la recherche validée au clavier et son chargement, arrive au lot 2.
export default function DecouvrirScreen() {
  const { colors, type, shape, spacing } = useTheme();
  const router = useRouter();
  const { inLibrary, saveRecipe, showIdeas, portionCost } = useCatalog();
  const [ideas, setIdeas] = useState<Recipe[]>([]);

  const [query, setQuery] = useState('');
  const [cheap, setCheap] = useState(true);
  const [vege, setVege] = useState(false);
  const [quick, setQuick] = useState(false);

  useEffect(() => {
    let active = true;
    discoverService.search(query).then((found) => {
      if (!active) return;
      setIdeas(found);
      showIdeas(found); // pour ouvrir leur fiche
    });
    return () => {
      active = false;
    };
  }, [query, showIdeas]);

  const list = useMemo(
    () => ideas.filter((r) => (!cheap || portionCost(r) < CHEAP) && (!vege || r.tags.includes('végé')) && (!quick || r.time < QUICK)),
    [ideas, cheap, vege, quick, portionCost],
  );
  const featured = list.find((r) => r.featured);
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
          subtitle="Des idées venues d’ailleurs, à importer"
          onBack={() => router.back()}
        />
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
        <Text style={[type.bodySmall, { color: colors.onSurfaceVariant }]}>
          Exemples enregistrés dans l’app : la recherche en ligne arrivera plus tard.
        </Text>

        {featured ? (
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
                  label="Importer"
                  icon="download"
                  onPress={() => handleImport(featured)}
                />
              )}
              <Button label="Voir" variant="text" onPress={() => router.push(`/recipe/${featured.id}`)} />
            </View>
          </View>
        ) : null}

        {list.length === 0 ? (
          <Text style={[type.bodyMedium, styles.center, { color: colors.onSurfaceVariant, paddingVertical: spacing[6] }]}>
            Rien trouvé. Essaie un ingrédient que tu as déjà ou retire un filtre.
          </Text>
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
  center: { textAlign: 'center' },
});
