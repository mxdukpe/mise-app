import React, { useState } from 'react';
import { AccessibilityInfo, Linking, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated from 'react-native-reanimated';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '../../ThemeProvider';
import { STORES } from '../../data/model';
import { recipeImage } from '../../data/recipeImages';
import { euro, euroSpoken, recipeQty } from '../../features/format';
import { useCatalog } from '../../features/catalog/CatalogProvider';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { ExpressiveShape } from '../../components/ui/ExpressiveShape';
import { IconButton } from '../../components/ui/IconButton';
import { Tag } from '../../components/ui/Tag';
import { entering, useReduceMotion } from '../../components/ui/motion';
import { AddToPlanSheet } from '../../components/sheets/AddToPlanSheet';
import { BODY_SCALE, TITLE_SCALE, TopAppBar } from '../../components/ui/TopAppBar';
import { LoadingIndicator } from '../../components/ui/LoadingIndicator';
import { OfflineBanner } from '../../components/ui/OfflineBanner';
import { applyForced, retry, useForcedState } from '../../features/dev/forcedState';

const HERO_HEIGHT = 216;
const FLOWER = 200;
const COOKIE = 80;
const HERO_BAR = 48; // bouton Retour du héros (size.tapMin)
const STEP_BADGE = 32;
const LINE_MIN_HEIGHT = 44;
const HAIRLINE_GAP = 2;
export default function RecipeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const reduced = useReduceMotion();
  const { colors, type, shape, spacing } = useTheme();
  // En très grande taille de texte : statistiques l'une sous l'autre.
  const stacked = useWindowDimensions().fontScale >= 1.5;

  const { status, reload, findRecipe, inLibrary, saveRecipe, ingredients, store, recipeCost, portionCost } = useCatalog();
  const recipe = findRecipe(id);
  // Contenu, chargement, introuvable (vide) ou erreur (l'état peut être forcé en développement, pour les captures).
  const view = applyForced(status === 'ready' ? (recipe ? 'ready' : 'empty') : status, useForcedState());
  const [message, setMessage] = useState<string | null>(null);
  // Photo d'une page importée qui refuse de s'afficher hors de son site : la fiche reprend sa forme décorative.
  const [photoBroken, setPhotoBroken] = useState(false);

  const say = (text: string) => {
    setMessage(text);
    AccessibilityInfo.announceForAccessibility(text);
  };

  // « Ajouter au planning » ouvre une feuille où l'on choisit le jour et le repas.
  const [planning, setPlanning] = useState(false);

  const handleImport = () => {
    if (!recipe) return;
    saveRecipe({ ...recipe, source: 'decouvrir' });
    say(`${recipe.name} est dans tes recettes`);
  };

  if (view !== 'ready' || !recipe) {
    return (
      <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.surface, paddingHorizontal: spacing[3] }}>
        <TopAppBar title="Recette" onBack={() => router.back()} />
        <View style={styles.stateWrap}>
          {view === 'loading' ? (
            <LoadingIndicator label="Chargement de la recette" />
          ) : view === 'error' ? (
            <EmptyState
              tone="error"
              title="Impossible d’ouvrir la recette"
              text="Elle est toujours enregistrée sur ton téléphone. Réessaie."
              action={{ label: 'Réessayer', icon: 'refresh', onPress: retry(reload) }}
            />
          ) : (
            <EmptyState
              title="Recette introuvable"
              text="Elle a peut-être été supprimée, ou pas encore synchronisée."
              action={{ label: 'Retour aux recettes', icon: 'arrow-back', onPress: () => router.back() }}
            />
          )}
        </View>
      </SafeAreaView>
    );
  }

  const total = recipeCost(recipe);
  const perPortion = portionCost(recipe);
  const storeName = STORES[store];
  const imported = inLibrary(recipe.id);
  const photo = photoBroken ? null : recipeImage(recipe.image);
  const sourceHost = recipe.sourceUrl ? new URL(recipe.sourceUrl).hostname.replace(/^www\./, '') : null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <ScrollView contentContainerStyle={{ paddingBottom: spacing[4] }}>
        <View
          style={[
            styles.hero,
            {
              minHeight: HERO_HEIGHT + insets.top,
              paddingTop: insets.top + spacing[2] + HERO_BAR,
              backgroundColor: colors.tertiaryContainer,
              borderBottomLeftRadius: shape.xxl,
              borderBottomRightRadius: shape.xxl,
            },
          ]}
        >
          {photo ? (
            // Photo de la recette à la place de la fleur, gardée sur le téléphone après le premier affichage.
            <Image
              source={photo}
              cachePolicy="disk"
              onError={() => setPhotoBroken(true)}
              contentFit="cover"
              accessibilityIgnoresInvertColors
              style={[styles.photo, { top: insets.top + spacing[5], borderRadius: shape.xl }]}
            />
          ) : (
            <View style={[styles.decor, { top: insets.top + spacing[5] }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <View style={styles.flower}>
                <ExpressiveShape name="flower" size={FLOWER} tone="strong" spin={40} />
              </View>
            </View>
          )}
          <View style={styles.cookie} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <ExpressiveShape name="cookie" size={COOKIE} color={colors.warningContainer} />
          </View>
          <View style={[styles.heroBar, { top: insets.top + spacing[2], left: spacing[3], right: spacing[3] }]}>
            <IconButton icon="arrow-back" label="Retour" variant="tonal" onPress={() => router.back()} />
            {imported ? (
              <IconButton
                icon="edit"
                label="Modifier la recette"
                hint="Nom, photo, ingrédients, étapes et étiquettes"
                variant="tonal"
                onPress={() => router.push({ pathname: '/recipe/nouvelle', params: { id: recipe.id } })}
              />
            ) : null}
          </View>
          <View style={[styles.heroTitle, { marginLeft: spacing[6], marginBottom: spacing[5], gap: spacing[2] }]}>
            <Text accessibilityRole="header" maxFontSizeMultiplier={TITLE_SCALE} style={[type.headlineLarge, { color: colors.onTertiaryContainer }]}>{recipe.name}</Text>
            <View style={[styles.wrap, { gap: spacing[1] }]}>{recipe.tags.map((t) => <Tag key={t} label={t} />)}</View>
          </View>
        </View>

        <Animated.View entering={entering(1, reduced)} style={{ padding: spacing[4], gap: spacing[4] }}>
          <OfflineBanner />
          <View style={[!stacked && styles.inline, { gap: spacing[2] }]}>
            <Stat value={`${recipe.time} min`} label="préparation" spoken={`${recipe.time} minutes de préparation`} stacked={stacked} />
            <Stat value={String(recipe.servings)} label="portions" spoken={`${recipe.servings} portions`} stacked={stacked} />
            <Stat value={euro(perPortion)} label="par portion" spoken={`${euroSpoken(perPortion)} par portion`} stacked={stacked} />
          </View>

          <View style={[styles.between, styles.baseline, styles.wrapRow]}>
            <Text maxFontSizeMultiplier={BODY_SCALE} accessibilityRole="header" style={[type.titleLarge, { color: colors.onSurface }]}>Ingrédients</Text>
            <Text maxFontSizeMultiplier={BODY_SCALE}
              style={[type.bodyMedium, styles.num, { color: colors.onSurfaceVariant }]}
              accessibilityLabel={`Pour ${recipe.servings} portions, ${euroSpoken(total)} chez ${storeName}`}
            >
              pour {recipe.servings} · {euro(total)} chez {storeName}
            </Text>
          </View>

          <View style={[styles.lines, { gap: HAIRLINE_GAP, borderRadius: shape.lg }]}>
            {recipe.ingredients.map((item) => {
              const ing = ingredients[item.id];
              const name = ing.recipeName ?? ing.name;
              const qty = recipeQty(ing, item.qty);
              return (
                <View
                  key={item.id}
                  accessible
                  accessibilityLabel={`${name}, ${qty}`}
                  style={[styles.between, styles.wrapRow, { minHeight: LINE_MIN_HEIGHT, paddingVertical: spacing[2], paddingHorizontal: spacing[4], gap: spacing[3], backgroundColor: colors.surfaceContainerLowest }]}
                >
                  <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyLarge, { color: colors.onSurface }]}>{name}</Text>
                  <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyMedium, styles.num, { color: colors.onSurfaceVariant }]}>{qty}</Text>
                </View>
              );
            })}
          </View>

          <Text maxFontSizeMultiplier={BODY_SCALE} accessibilityRole="header" style={[type.titleLarge, { color: colors.onSurface }]}>Étapes</Text>
          {recipe.steps.map((s, i) => (
            <View key={i} style={[styles.row, { gap: spacing[3] }]} accessible accessibilityLabel={`Étape ${i + 1} : ${s}`}>
              <View style={[styles.stepBadge, { borderRadius: shape.full, backgroundColor: colors.primaryContainer }]}>
                <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.labelLarge, { color: colors.onPrimaryContainer, fontFamily: type.titleMedium.fontFamily }]}>{i + 1}</Text>
              </View>
              <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyLarge, styles.stepText, { color: colors.onSurface }]}>{s}</Text>
            </View>
          ))}
          {recipe.sourceUrl && sourceHost ? (
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={`Recette d’origine sur ${sourceHost}`}
              onPress={() => Linking.openURL(recipe.sourceUrl!).catch(() => {})}
              style={{ paddingVertical: spacing[2] }}
            >
              <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyMedium, { color: colors.primary, textDecorationLine: 'underline' }]}>
                Recette d’origine : {sourceHost}
              </Text>
            </Pressable>
          ) : null}
        </Animated.View>
      </ScrollView>

      <View
        style={{
          paddingTop: spacing[3],
          paddingHorizontal: spacing[4],
          paddingBottom: Math.max(insets.bottom, spacing[8]),
          gap: spacing[2],
          backgroundColor: colors.surface,
        }}
      >
        {message ? (
          <Animated.Text maxFontSizeMultiplier={BODY_SCALE} entering={entering(0, true)} accessibilityLiveRegion="polite" style={[type.labelLarge, { color: colors.primary, textAlign: 'center' }]}>
            {message}
          </Animated.Text>
        ) : null}
        {imported ? (
          <Button
            label="Ajouter au planning"
            hint="Choisis le jour et le repas"
            size="m"
            block
            icon="edit-calendar"
            onPress={() => setPlanning(true)}
          />
        ) : (
          <Button
            label="Ajouter à mes recettes"
            size="m"
            block
            icon="add"
            onPress={handleImport}
          />
        )}
      </View>
      <AddToPlanSheet recipe={planning ? recipe : null} onClose={() => setPlanning(false)} onAdded={say} />
    </View>
  );
}

function Stat({ value, label, spoken, stacked }: { value: string; label: string; spoken: string; stacked: boolean }) {
  const { colors, type, shape, spacing } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={spoken}
      style={[!stacked && styles.stat, styles.statBox, { borderRadius: shape.lgPlus, paddingVertical: spacing[3], paddingHorizontal: spacing[2], backgroundColor: colors.surfaceContainerLow }]}
    >
      <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.headlineSmall, styles.num, { color: colors.onSurface }]}>{value}</Text>
      <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodySmall, { color: colors.onSurfaceVariant }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stateWrap: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  hero: { overflow: 'hidden', justifyContent: 'flex-end' },
  decor: { position: 'absolute', right: -56 },
  photo: { position: 'absolute', right: 16, width: 128, height: 128 },
  flower: { width: FLOWER, height: FLOWER },
  cookie: { position: 'absolute', left: 170, bottom: -34 },
  heroBar: { position: 'absolute', flexDirection: 'row', justifyContent: 'space-between' },
  heroTitle: { marginRight: 150 },
  row: { flexDirection: 'row' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  wrapRow: { flexWrap: 'wrap', columnGap: 12 },
  inline: { flexDirection: 'row', alignItems: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  baseline: { alignItems: 'baseline' },
  stat: { flex: 1 },
  statBox: { alignItems: 'center' },
  num: { fontVariant: ['tabular-nums'] },
  lines: { overflow: 'hidden' },
  stepBadge: { width: STEP_BADGE, height: STEP_BADGE, alignItems: 'center', justifyContent: 'center' },
  stepText: { flex: 1 },
});
