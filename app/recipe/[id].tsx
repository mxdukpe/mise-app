import React, { useState } from 'react';
import { AccessibilityInfo, Linking, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated from 'react-native-reanimated';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTheme } from '../../ThemeProvider';
import { STORES } from '../../data/model';
import { euro, euroSpoken, recipeQty } from '../../features/format';
import { useCatalog } from '../../features/catalog/CatalogProvider';
import { useSettings } from '../../features/settings/SettingsProvider';
import { DEFAULT_PORTIONS } from '../../features/settings/settings';
import { scaledIngredients } from '../../features/recipes/scale';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { Receipt } from '../../components/ui/Receipt';
import { RecipeThumb } from '../../components/ui/RecipeThumb';
import { IconButton } from '../../components/ui/IconButton';
import { Tag } from '../../components/ui/Tag';
import { entering, useReduceMotion } from '../../components/ui/motion';
import { AddToPlanSheet } from '../../components/sheets/AddToPlanSheet';
import { BODY_SCALE, TITLE_SCALE, TopAppBar } from '../../components/ui/TopAppBar';
import { LoadingIndicator } from '../../components/ui/LoadingIndicator';
import { OfflineBanner } from '../../components/ui/OfflineBanner';
import { applyForced, retry, useForcedState } from '../../features/dev/forcedState';
import { GridPaper } from '../../components/ui/GridPaper';

const PHOTO_HEIGHT = 240;
const LINE_MIN_HEIGHT = 40;
const STEP_NUMBER = 34;
export default function RecipeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const reduced = useReduceMotion();
  const { colors, type, spacing, elevation, fonts } = useTheme();
  // En très grande taille de texte : statistiques l'une sous l'autre.
  const stacked = useWindowDimensions().fontScale >= 1.5;

  const { status, reload, findRecipe, inLibrary, saveRecipe, ingredients, store, portionCost } = useCatalog();
  // La fiche s'affiche pour les portions des réglages, quelles que soient celles de la recette d'origine.
  const portions = useSettings().settings?.portions ?? DEFAULT_PORTIONS;
  const recipe = findRecipe(id);
  // Contenu, chargement, introuvable (vide) ou erreur (l'état peut être forcé en développement, pour les captures).
  const view = applyForced(status === 'ready' ? (recipe ? 'ready' : 'empty') : status, useForcedState());
  const [message, setMessage] = useState<string | null>(null);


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
        <GridPaper />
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

  const perPortion = portionCost(recipe);
  const total = perPortion * portions;
  const adapted = portions !== recipe.servings;
  const storeName = STORES[store];
  const imported = inLibrary(recipe.id);
  const sourceHost = recipe.sourceUrl ? new URL(recipe.sourceUrl).hostname.replace(/^www\./, '') : null;

  // Titre coupé en deux comme dans le carnet : « Atassi, » puis « riz et haricots » en italique quand le nom a une
  // parenthèse ; sinon le nom entier.
  const [main, aside] = (() => {
    const m = /^(.*?)\s*\((.*)\)\s*$/.exec(recipe.name);
    return m ? [`${m[1]},`, m[2]] : [recipe.name, null];
  })();

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <GridPaper />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + spacing[2], paddingHorizontal: spacing[4], paddingBottom: spacing[6], gap: spacing[5] }}>
        <View style={styles.bar}>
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

        {/* Photo en polaroïd scotché, avec une légende écrite à la main */}
        <Animated.View entering={entering(0, reduced)} style={styles.photoWrap}>
          <View style={[styles.tape, styles.tapeLeft, { backgroundColor: colors.matcha }]} />
          <View style={[styles.tape, styles.tapeRight, { backgroundColor: colors.bonbon }]} />
          <View style={[styles.polaroid, elevation.level2, { backgroundColor: colors.surfaceContainerLowest, borderColor: colors.outline }]}>
            <RecipeThumb recipe={recipe} width="100%" height={PHOTO_HEIGHT} radius={3} />
            <Text maxFontSizeMultiplier={1.4} numberOfLines={1} style={[type.hand, styles.caption, { color: colors.onSurface }]}>
              {recipe.source === 'lien' && sourceHost ? `trouvée sur ${sourceHost}` : recipe.tags.includes('béninois') ? 'comme à Cotonou' : 'fait maison'}
            </Text>
          </View>
        </Animated.View>

        <Animated.View entering={entering(1, reduced)} style={{ gap: spacing[3] }}>
          <Text accessibilityRole="header" accessibilityLabel={recipe.name} maxFontSizeMultiplier={TITLE_SCALE} style={[type.headlineLarge, { color: colors.onSurface }]}>
            {main}
            {aside ? <Text style={[type.accent, { color: colors.onSurface, fontSize: 34, lineHeight: 38 }]}> {aside}</Text> : null}
          </Text>
          {recipe.tags.length ? <View style={[styles.wrap, { gap: spacing[2] }]}>{recipe.tags.map((t) => <Tag key={t} label={t} />)}</View> : null}
        </Animated.View>

        <OfflineBanner />

        {/* Temps, portions et prix en ticket de caisse */}
        <Receipt>
          <View style={[!stacked && styles.inline]}>
            <Stat value={`${recipe.time} min`} label="TEMPS" spoken={`${recipe.time} minutes de préparation`} stacked={stacked} />
            <Stat value={String(portions)} label="PORTIONS" spoken={`${portions} portions`} stacked={stacked} divided />
            <Stat value={euro(perPortion)} label="LA PORTION" spoken={`${euroSpoken(perPortion)} par portion`} stacked={stacked} />
          </View>
        </Receipt>

        {/* Ingrédients : liste de courses avec pointillés */}
        <View style={[styles.sheet, elevation.level2, { backgroundColor: colors.surfaceContainerLowest, borderColor: colors.outline, padding: spacing[4], gap: spacing[1] }]}>
          <View style={[styles.between, styles.baseline, styles.wrapRow]}>
            <Text maxFontSizeMultiplier={BODY_SCALE} accessibilityRole="header" style={[type.titleLarge, { color: colors.onSurface }]}>
              Ingrédients <Text style={[type.accentSmall, { color: colors.onSurface }]}>pour {portions}</Text>
            </Text>
            <Text
              maxFontSizeMultiplier={BODY_SCALE}
              style={[type.monoSmall, styles.num, { color: colors.onSurfaceVariant }]}
              accessibilityLabel={`Pour ${portions} portions, ${euroSpoken(total)} chez ${storeName}`}
            >
              {euro(total)} · {storeName.toUpperCase()}
            </Text>
          </View>
          {adapted ? (
            <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.hand, { color: colors.tertiary, fontSize: 19, lineHeight: 22 }]}>
              recette prévue pour {recipe.servings}, quantités adaptées !
            </Text>
          ) : null}
          {scaledIngredients(recipe, portions).map((item) => {
            const ing = ingredients[item.id];
            const name = ing.recipeName ?? ing.name;
            const qty = recipeQty(ing, item.qty);
            return (
              <View
                key={item.id}
                accessible
                accessibilityLabel={`${name}, ${qty}`}
                style={[styles.ingLine, { minHeight: LINE_MIN_HEIGHT, gap: spacing[2], borderBottomColor: colors.outlineVariant }]}
              >
                <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyLarge, styles.ingName, { color: colors.onSurface }]}>{name}</Text>
                <View style={[styles.dots, { borderColor: colors.outlineVariant }]} />
                <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.mono, styles.num, { color: colors.onSurface, fontFamily: fonts.monoBold }]}>{qty}</Text>
              </View>
            );
          })}
        </View>

        {/* Étapes : grands chiffres en italique */}
        <View style={{ gap: spacing[4] }}>
          <Text maxFontSizeMultiplier={BODY_SCALE} accessibilityRole="header" style={[type.titleLarge, { color: colors.onSurface }]}>
            Étapes <Text style={[type.accentSmall, { color: colors.onSurface }]}>en {recipe.steps.length} temps</Text>
          </Text>
          {recipe.steps.length ? (
            recipe.steps.map((step, i) => (
              <View key={i} style={[styles.row, { gap: spacing[3] }]} accessible accessibilityLabel={`Étape ${i + 1} : ${step}`}>
                <Text maxFontSizeMultiplier={1.2} style={[type.accent, styles.stepNumber, { color: colors.onSurface }]}>{i + 1}</Text>
                <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyLarge, styles.stepText, { color: colors.onSurface }]}>{step}</Text>
              </View>
            ))
          ) : (
            <Text style={[type.hand, { color: colors.tertiary }]}>pas encore d’étapes : ajoute-les avec le crayon</Text>
          )}
          {recipe.sourceUrl && sourceHost ? (
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={`Recette d’origine sur ${sourceHost}`}
              onPress={() => Linking.openURL(recipe.sourceUrl!).catch(() => {})}
              style={{ paddingVertical: spacing[2] }}
            >
              <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.mono, { color: colors.onSurface, textDecorationLine: 'underline' }]}>
                Recette d’origine : {sourceHost}
              </Text>
            </Pressable>
          ) : null}
        </View>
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

function Stat({ value, label, spoken, stacked, divided }: { value: string; label: string; spoken: string; stacked: boolean; divided?: boolean }) {
  const { colors, type, spacing } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={spoken}
      style={[
        !stacked && styles.stat,
        styles.statBox,
        { paddingVertical: spacing[1] },
        divided && !stacked ? { borderLeftWidth: 1.5, borderRightWidth: 1.5, borderStyle: 'dashed', borderColor: colors.outline } : null,
      ]}
    >
      <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.monoSmall, { color: colors.onSurfaceVariant }]}>{label}</Text>
      <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.titleLarge, styles.num, { color: colors.onSurface }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stateWrap: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  bar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  photoWrap: { paddingTop: 8, paddingHorizontal: 4 },
  polaroid: { padding: 9, paddingBottom: 12, borderWidth: 1.5, borderRadius: 6, transform: [{ rotate: '-1.5deg' }] },
  caption: { textAlign: 'center', marginTop: 6 },
  tape: { position: 'absolute', top: 0, width: 72, height: 20, opacity: 0.85, zIndex: 2 },
  tapeLeft: { left: 36, transform: [{ rotate: '-8deg' }] },
  tapeRight: { right: 36, transform: [{ rotate: '6deg' }] },
  sheet: { borderWidth: 1.5, borderRadius: 18 },
  ingLine: { flexDirection: 'row', alignItems: 'flex-end', paddingBottom: 6, borderBottomWidth: 1 },
  ingName: { flexShrink: 1 },
  dots: { flex: 1, minWidth: 12, borderBottomWidth: 2, borderStyle: 'dotted', marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  wrapRow: { flexWrap: 'wrap', columnGap: 12 },
  inline: { flexDirection: 'row', alignItems: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  baseline: { alignItems: 'baseline' },
  stat: { flex: 1 },
  statBox: { alignItems: 'center' },
  num: { fontVariant: ['tabular-nums'] },
  stepNumber: { width: STEP_NUMBER, textAlign: 'center', lineHeight: 40 },
  stepText: { flex: 1, paddingTop: 6 },
});
