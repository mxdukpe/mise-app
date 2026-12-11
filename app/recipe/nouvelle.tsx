import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { useTheme } from '../../ThemeProvider';
import { Ingredient, IngredientId, Recipe, RecipeIngredient } from '../../data/model';
import { recipeImage } from '../../data/recipeImages';
import { recipeQty } from '../../features/format';
import { useCatalog } from '../../features/catalog/CatalogProvider';
import { useSettings } from '../../features/settings/SettingsProvider';
import { DEFAULT_PORTIONS } from '../../features/settings/settings';
import { toDraft } from '../../features/recipes/importParse';
import { cleanTag, moveItem, removeItem, replaceItem, tagOptions } from '../../features/recipes/editList';
import { PhotoError, pickPhoto, uploadPhoto } from '../../services/photos';
import { useOffline } from '../../features/sync/SyncProvider';
import { ImportError, importRecipe } from '../../services/importRecipe';
import { Button } from '../../components/ui/Button';
import { Chip } from '../../components/ui/Chip';
import { IconButton } from '../../components/ui/IconButton';
import { TopAppBar } from '../../components/ui/TopAppBar';
import { useReduceMotion } from '../../components/ui/motion';
import { GridPaper } from '../../components/ui/GridPaper';
import { useSnackbar } from '../../components/ui/Snackbar';

const FIELD_HEIGHT = 52;
const STEP_FIELD_MIN = 80;
const PICKER_MAX = 200;
const STEP_BADGE = 28;
const PHOTO_HEIGHT = 200;
const HAIRLINE = 2;

// Nouvelle recette (importée d'un lien ou écrite à la main), ou modification d'une recette existante avec `?id=`.
// Ingrédients et étapes : modifier (appui), monter, descendre, retirer. Étiquettes : celles de Mise ou les siennes.
// Photo : celle de la page importée, ou la sienne (galerie ou appareil), envoyée dans Supabase.
export default function NouvelleRecetteScreen() {
  const { colors, type, shape, spacing, elevation } = useTheme();
  const router = useRouter();
  const { show } = useSnackbar();
  const insets = useSafeAreaInsets();
  const reduced = useReduceMotion();
  const { id: editId } = useLocalSearchParams<{ id?: string }>();
  const { saveRecipe, addIngredients, ingredients: CATALOG, recipes, findRecipe } = useCatalog();
  const editing = editId ? findRecipe(editId) : undefined;
  const offline = useOffline();
  // Nouveaux ingrédients d'une recette importée (sans prix) : ajoutés au catalogue à l'enregistrement seulement.
  const [drafts, setDrafts] = useState<Record<IngredientId, Ingredient>>({});
  const INGREDIENTS = { ...CATALOG, ...drafts };
  // Ingrédients connus de Mise, par ordre alphabétique du nom affiché en recette.
  const ALL_INGREDIENTS = Object.keys(CATALOG).sort((a, b) =>
    (INGREDIENTS[a].recipeName ?? INGREDIENTS[a].name).localeCompare(INGREDIENTS[b].recipeName ?? INGREDIENTS[b].name, 'fr'),
  );

  // Importer depuis un lien (Marmiton, Cuisine AZ…) : remplit le formulaire, qu'on vérifie avant d'enregistrer.
  const [url, setUrl] = useState('');
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importNote, setImportNote] = useState<string | null>(null);
  const [image, setImage] = useState<string | undefined>(undefined);
  const [sourceUrl, setSourceUrl] = useState<string | undefined>(undefined);

  // Formulaire vide, comme le brouillon du prototype.
  const [name, setName] = useState('');
  const [time, setTime] = useState('');
  // Une nouvelle recette part des portions des réglages : on tape les quantités pour son foyer. Une recette importée
  // garde celles de sa page ; la fiche les adapte ensuite aux réglages.
  const defaultPortions = useSettings().settings?.portions ?? DEFAULT_PORTIONS;
  const [portions, setPortions] = useState(() => String(defaultPortions));
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>([]);
  const [steps, setSteps] = useState<string[]>([]);
  const [customTag, setCustomTag] = useState('');
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  // La photo d'une page importée peut refuser de s'afficher ailleurs que sur son site : on propose alors la sienne.
  const [photoBroken, setPhotoBroken] = useState(false);

  // Modifier une recette : le formulaire part de ses valeurs, une seule fois.
  const loaded = useRef(false);
  useEffect(() => {
    if (!editing || loaded.current) return;
    loaded.current = true;
    setName(editing.name);
    setTime(String(editing.time));
    setPortions(String(editing.servings));
    setSelectedTags(editing.tags);
    setIngredients(editing.ingredients);
    setSteps(editing.steps);
    setImage(editing.image);
    setSourceUrl(editing.sourceUrl);
  }, [editing]);

  // Feuille « Ajouter un ingrédient »
  const [showIngModal, setShowIngModal] = useState(false);
  const [selectedIngId, setSelectedIngId] = useState<IngredientId>(ALL_INGREDIENTS[0]);
  const [ingQty, setIngQty] = useState('');
  const [ingEdit, setIngEdit] = useState<number | null>(null); // ligne modifiée, null pour un ajout

  // Feuille « Ajouter une étape »
  const [showStepModal, setShowStepModal] = useState(false);
  const [stepText, setStepText] = useState('');
  const [stepEdit, setStepEdit] = useState<number | null>(null);
  const [reorderIng, setReorderIng] = useState(false);
  const [reorderSteps, setReorderSteps] = useState(false);

  const toggleTag = (t: string) => {
    setSelectedTags((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  };

  const removeIngredient = (index: number) => {
    setIngredients((prev) => removeItem(prev, index));
  };

  const openIngredient = (index: number | null) => {
    setIngEdit(index);
    const item = index === null ? null : ingredients[index];
    setSelectedIngId(item?.id ?? ALL_INGREDIENTS[0]);
    setIngQty(item ? String(item.qty).replace('.', ',') : '');
    setShowIngModal(true);
  };

  const handleAddIngredient = () => {
    const q = parseFloat(ingQty.replace(',', '.'));
    if (!(q > 0)) {
      Alert.alert('Quantité manquante', 'Indique une quantité, par exemple 200.');
      return;
    }
    const item = { id: selectedIngId, qty: q };
    setIngredients((prev) => (ingEdit === null ? [...prev, item] : replaceItem(prev, ingEdit, item)));
    setShowIngModal(false);
    setIngQty('');
    setIngEdit(null);
  };

  const openStep = (index: number | null) => {
    setStepEdit(index);
    setStepText(index === null ? '' : steps[index]);
    setShowStepModal(true);
  };

  const handleAddStep = () => {
    const text = stepText.trim();
    if (!text) return;
    setSteps((prev) => (stepEdit === null ? [...prev, text] : replaceItem(prev, stepEdit, text)));
    setStepText('');
    setStepEdit(null);
    setShowStepModal(false);
  };

  const addCustomTag = () => {
    const tag = cleanTag(customTag);
    if (tag && !selectedTags.includes(tag)) setSelectedTags((prev) => [...prev, tag]);
    setCustomTag('');
  };

  const choosePhoto = async (source: 'library' | 'camera') => {
    setPhotoError(null);
    try {
      const picked = await pickPhoto(source);
      if (!picked) return;
      setPhotoBusy(true);
      setImage(await uploadPhoto(picked));
      setPhotoBroken(false);
    } catch (e) {
      setPhotoError(e instanceof PhotoError ? e.message : 'Photo impossible à ajouter. Réessaie.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleImport = async () => {
    setImporting(true);
    setImportError(null);
    setImportNote(null);
    try {
      const draft = toDraft(await importRecipe(url.trim()), CATALOG);
      setName(draft.name);
      setTime(draft.time ? String(draft.time) : '');
      setPortions(String(draft.servings ?? defaultPortions));
      setIngredients(draft.ingredients);
      setSteps(draft.steps);
      setDrafts(draft.drafts);
      setImage(draft.image);
      setPhotoBroken(false);
      setSourceUrl(draft.sourceUrl);
      const fresh = Object.keys(draft.drafts).length;
      const notes = ['Recette importée : vérifie les quantités avant d’enregistrer.'];
      if (fresh) notes.push(`${fresh} ${fresh > 1 ? 'nouveaux ingrédients' : 'nouvel ingrédient'} sans prix : tu l’indiqueras en magasin, dans Courses.`);
      if (draft.skipped.length) notes.push(`Pas dans la liste de courses : ${draft.skipped.join(', ')}.`);
      setImportNote(notes.join(' '));
    } catch (e) {
      setImportError(e instanceof ImportError ? e.message : 'Import impossible. Réessaie.');
    } finally {
      setImporting(false);
    }
  };

  const handleSave = () => {
    const minutes = parseInt(time, 10);
    const servings = parseInt(portions, 10);
    if (!name.trim() || !(minutes > 0) || !(servings > 0) || ingredients.length === 0) {
      Alert.alert('Recette incomplète', 'Donne-lui un nom, un temps, un nombre de portions et au moins un ingrédient.');
      return;
    }
    const source = editing?.source ?? (sourceUrl ? 'lien' : 'perso');
    const newRecipe: Recipe = {
      id: editing?.id ?? `${sourceUrl ? 'lien' : 'perso'}-${Date.now()}`,
      name: name.trim(),
      time: minutes,
      servings,
      tone: editing?.tone ?? (selectedTags.includes('rapide') ? 'tertiary' : 'primary'),
      shape: editing?.shape ?? 'cookie',
      tags: selectedTags,
      ingredients,
      steps,
      source,
      ...(image && !photoBroken ? { image } : {}),
      ...(sourceUrl ? { sourceUrl } : {}),
    };
    // Les nouveaux ingrédients encore utilisés rejoignent le catalogue avant la recette (clé étrangère).
    const used = Object.fromEntries(Object.entries(drafts).filter(([id]) => ingredients.some((i) => i.id === id)));
    addIngredients(used)
      .then(() => saveRecipe(newRecipe))
      .then(() => {
        // On revient là d'où l'on vient (Recettes, ou la fiche si on la modifiait) au lieu d'ouvrir un nouvel écran.
        if (router.canGoBack()) router.back();
        else router.replace('/recettes');
        if (editing) show('Recette modifiée');
        else show(`${newRecipe.name} ajoutée à tes recettes`, { label: 'Voir', onPress: () => router.push(`/recipe/${newRecipe.id}`) });
      })
      .catch(() => Alert.alert('Enregistrement impossible', 'Réessaie dans un instant.'));
  };

  return (
    <SafeAreaView edges={['top']} style={[styles.container, { backgroundColor: colors.surface }]}>
      <GridPaper />
      <TopAppBar
        title={editing ? 'Modifier,' : 'Nouvelle recette,'}
        accent={editing ? 'à ta façon.' : 'à ta façon.'}
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={[styles.scroll, { padding: spacing[4], gap: spacing[5] }]}>
        {/* Importer depuis un lien (pas en modification) */}
        {editing ? null : (
        <View style={[elevation.level2, { gap: spacing[3], padding: spacing[4], borderRadius: shape.lgPlus, borderWidth: 1.5, borderColor: colors.outline, backgroundColor: colors.peche }]}>
          <Text accessibilityRole="header" style={[type.titleLarge, { color: INK }]}>Importer depuis un lien</Text>
          <Text style={[type.bodyMedium, { color: INK }]}>
            Colle le lien d’une recette (Marmiton, Cuisine AZ, 750g…) : Mise remplit le formulaire, tu vérifies.
          </Text>
          <TextInput
            value={url}
            onChangeText={setUrl}
            placeholder="https://www.marmiton.org/recettes/…"
            accessibilityLabel="Lien de la recette"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            returnKeyType="go"
            onSubmitEditing={() => url.trim() && !importing && handleImport()}
            placeholderTextColor={colors.onSurfaceVariant}
            style={[
              styles.input,
              type.bodyLarge,
              {
                borderRadius: shape.md,
                borderColor: colors.outline,
                backgroundColor: colors.surfaceContainerLowest,
                color: colors.onSurface,
                paddingHorizontal: spacing[3],
                height: FIELD_HEIGHT,
              },
            ]}
          />
          {offline ? (
            <Text style={[type.bodyMedium, { color: colors.onSurfaceVariant }]}>Hors ligne : l’import a besoin d’internet. Tu peux écrire ta recette.</Text>
          ) : null}
          {importError ? (
            <Text accessibilityLiveRegion="polite" style={[type.bodyMedium, { color: colors.error }]}>{importError}</Text>
          ) : null}
          {importNote ? (
            <Text accessibilityLiveRegion="polite" style={[type.bodyMedium, { color: colors.onSurface }]}>{importNote}</Text>
          ) : null}
          <Button
            label={importing ? 'Import en cours…' : 'Importer la recette'}
            variant="tonal"
            icon="download"
            disabled={importing || offline || !url.trim()}
            onPress={handleImport}
          />
        </View>

        )}

        {editing ? null : (
          <Text style={[type.hand, { color: colors.tertiary, textAlign: 'center', transform: [{ rotate: '-2deg' }] }]}>
            {sourceUrl ? 'vérifie et complète ↓' : 'ou écris-la toi-même ↓'}
          </Text>
        )}

        {/* Photo : celle de la page importée, ou la sienne */}
        <View style={{ gap: spacing[2] }}>
          {image && recipeImage(image) && !photoBroken ? (
            <Image
              source={recipeImage(image)!}
              contentFit="cover"
              accessibilityLabel="Photo de la recette"
              onError={() => setPhotoBroken(true)}
              style={{ height: PHOTO_HEIGHT, borderRadius: shape.lg, backgroundColor: colors.surfaceContainerHigh }}
            />
          ) : (
            <View style={[styles.photoEmpty, { height: PHOTO_HEIGHT, borderRadius: shape.lg, borderColor: colors.outline, padding: spacing[4] }]}>
              <Text style={[type.hand, { color: colors.tertiary, textAlign: 'center' }]}>
                {photoBroken ? 'la photo de ce site ne s’affiche pas ici : ajoute la tienne !' : 'ta photo ici'}
              </Text>
            </View>
          )}
          {photoError ? <Text accessibilityLiveRegion="polite" style={[type.bodyMedium, { color: colors.error }]}>{photoError}</Text> : null}
          <View style={[styles.wrap, { gap: spacing[2] }]}>
            <Button
              label={photoBusy ? 'Envoi…' : image && !photoBroken ? 'Changer la photo' : 'Ajouter une photo'}
              variant="tonal"
              icon="photo-library"
              disabled={photoBusy || offline}
              onPress={() => choosePhoto('library')}
            />
            {Platform.OS === 'web' ? null : (
              <Button label="Prendre une photo" variant="outlined" icon="photo-camera" disabled={photoBusy || offline} onPress={() => choosePhoto('camera')} />
            )}
            {image && !photoBroken ? <Button label="Retirer" variant="text" onPress={() => setImage(undefined)} /> : null}
          </View>
        </View>

        {/* Name input */}
        <View style={{ gap: spacing[1] }}>
          <Text style={[type.labelMedium, { color: colors.onSurfaceVariant }]}>Nom de la recette</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Ex. Gratin de pâtes au thon"
            accessibilityLabel="Nom de la recette"
            placeholderTextColor={colors.onSurfaceVariant}
            style={[
              styles.input,
              type.bodyLarge,
              {
                borderRadius: shape.md,
                borderColor: colors.outline,
                backgroundColor: colors.surfaceContainerLowest,
                color: colors.onSurface,
                paddingHorizontal: spacing[3],
                height: FIELD_HEIGHT,
              },
            ]}
          />
        </View>

        {/* Time and Servings Row */}
        <View style={[styles.row, { gap: spacing[3] }]}>
          <View style={[styles.flex1, { gap: spacing[1] }]}>
            <Text style={[type.labelMedium, { color: colors.onSurfaceVariant }]}>Temps (min)</Text>
            <TextInput
              value={time}
              onChangeText={setTime}
              keyboardType="numeric"
              accessibilityLabel="Temps de préparation, en minutes"
              placeholder="25"
              placeholderTextColor={colors.onSurfaceVariant}
              style={[
                styles.input,
                type.bodyLarge,
                {
                  borderRadius: shape.md,
                  borderColor: colors.outline,
                  backgroundColor: colors.surfaceContainerLowest,
                  color: colors.onSurface,
                  paddingHorizontal: spacing[3],
                  height: FIELD_HEIGHT,
                },
              ]}
            />
          </View>
          <View style={[styles.flex1, { gap: spacing[1] }]}>
            <Text style={[type.labelMedium, { color: colors.onSurfaceVariant }]}>Portions</Text>
            <TextInput
              value={portions}
              onChangeText={setPortions}
              keyboardType="numeric"
              accessibilityLabel="Nombre de portions pour les quantités saisies"
              placeholder="4"
              placeholderTextColor={colors.onSurfaceVariant}
              style={[
                styles.input,
                type.bodyLarge,
                {
                  borderRadius: shape.md,
                  borderColor: colors.outline,
                  backgroundColor: colors.surfaceContainerLowest,
                  color: colors.onSurface,
                  paddingHorizontal: spacing[3],
                  height: FIELD_HEIGHT,
                },
              ]}
            />
          </View>
        </View>

        {/* Tags */}
        <View style={{ gap: spacing[2] }}>
          <Text style={[type.labelMedium, { color: colors.onSurfaceVariant }]}>Étiquettes</Text>
          <View style={[styles.wrap, { gap: spacing[2] }]}>
            {tagOptions(recipes.map((r) => r.tags), selectedTags).map((tag) => (
              <Chip
                key={tag}
                label={tag.charAt(0).toUpperCase() + tag.slice(1)}
                selected={selectedTags.includes(tag)}
                onPress={() => toggleTag(tag)}
              />
            ))}
          </View>
          <View style={[styles.row, { gap: spacing[2], alignItems: 'center' }]}>
            <TextInput
              value={customTag}
              onChangeText={setCustomTag}
              placeholder="Nouvelle étiquette (ex. du dimanche)"
              accessibilityLabel="Nouvelle étiquette"
              returnKeyType="done"
              onSubmitEditing={addCustomTag}
              maxLength={24}
              placeholderTextColor={colors.onSurfaceVariant}
              style={[
                styles.input,
                styles.flex1,
                type.bodyLarge,
                { borderRadius: shape.md, borderColor: colors.outline, backgroundColor: colors.surfaceContainerLowest, color: colors.onSurface, paddingHorizontal: spacing[3], height: FIELD_HEIGHT },
              ]}
            />
            <IconButton icon="add" label="Ajouter l’étiquette" variant="tonal" disabled={!customTag.trim()} onPress={addCustomTag} />
          </View>
        </View>

        {/* Ingredients section */}
        <View style={{ gap: spacing[3] }}>
          <View style={styles.between}>
            <Text accessibilityRole="header" style={[type.titleMedium, { color: colors.onSurface }]}>
              Ingrédients · {ingredients.length}
            </Text>
            {ingredients.length > 1 ? (
              <Button label={reorderIng ? 'Terminé' : 'Réorganiser'} variant="text" onPress={() => setReorderIng(!reorderIng)} />
            ) : null}
          </View>

          <View style={[styles.listGroup, { borderRadius: shape.lg, gap: HAIRLINE }]}>
            {ingredients.map((item, index) => {
              const ing = INGREDIENTS[item.id];
              if (!ing) return null;
              const ingName = ing.recipeName ?? ing.name;
              const isNew = !!drafts[item.id];
              return (
                <View
                  key={index}
                  style={[
                    styles.between,
                    {
                      minHeight: FIELD_HEIGHT,
                      paddingHorizontal: spacing[3],
                      backgroundColor: colors.surfaceContainerLowest,
                    },
                  ]}
                >
                  <Text
                    accessibilityRole="button"
                    accessibilityHint="Modifier la quantité"
                    style={[type.bodyMedium, { color: colors.onSurface, flex: 1 }]}
                    onPress={() => openIngredient(index)}
                  >
                    {ingName}
                    {isNew ? <Text style={[type.bodySmall, { color: colors.onSurfaceVariant }]}>{'  '}nouveau</Text> : null}
                  </Text>
                  <Text style={[type.bodySmall, { color: colors.onSurfaceVariant, marginRight: spacing[1] }]}>
                    {recipeQty(INGREDIENTS[item.id], item.qty)}
                  </Text>
                  <RowActions
                    name={ingName}
                    first={index === 0}
                    last={index === ingredients.length - 1}
                    reorder={reorderIng}
                    onMove={(d) => setIngredients((prev) => moveItem(prev, index, d))}
                    onRemove={() => removeIngredient(index)}
                  />
                </View>
              );
            })}
          </View>

          <Button
            label="Ajouter un ingrédient"
            variant="outlined"
            icon="add"
            onPress={() => openIngredient(null)}
          />
        </View>

        {/* Steps section */}
        <View style={{ gap: spacing[3] }}>
          <View style={styles.between}>
            <Text accessibilityRole="header" style={[type.titleMedium, { color: colors.onSurface }]}>
              Étapes · {steps.length}
            </Text>
            {steps.length > 1 ? (
              <Button label={reorderSteps ? 'Terminé' : 'Réorganiser'} variant="text" onPress={() => setReorderSteps(!reorderSteps)} />
            ) : null}
          </View>

          <View style={{ gap: spacing[2] }}>
            {steps.map((s, index) => (
              <View
                key={index}
                style={[
                  styles.stepRow,
                  {
                    padding: spacing[3],
                    borderRadius: shape.lg,
                    backgroundColor: colors.surfaceContainerLowest,
                    gap: spacing[3],
                  },
                ]}
              >
                <View
                  style={[
                    styles.stepBadge,
                    {
                      borderRadius: shape.full,
                      backgroundColor: colors.primaryContainer,
                    },
                  ]}
                >
                  <Text style={[type.labelLarge, { color: colors.onPrimaryContainer }]}>
                    {index + 1}
                  </Text>
                </View>
                <Text
                  accessibilityRole="button"
                  accessibilityHint="Modifier l’étape"
                  style={[type.bodyMedium, { color: colors.onSurface, flex: 1 }]}
                  onPress={() => openStep(index)}
                >
                  {s}
                </Text>
                <RowActions
                  name={`l’étape ${index + 1}`}
                  first={index === 0}
                  last={index === steps.length - 1}
                  reorder={reorderSteps}
                  onMove={(d) => setSteps((prev) => moveItem(prev, index, d))}
                  onRemove={() => setSteps((prev) => removeItem(prev, index))}
                />
              </View>
            ))}
          </View>

          <Button
            label="Ajouter une étape"
            variant="outlined"
            icon="add"
            onPress={() => openStep(null)}
          />
        </View>

        {/* Save button */}
        <View style={{ marginTop: spacing[4], paddingBottom: Math.max(insets.bottom, spacing[4]) }}>
          <Button
            label="Enregistrer la recette"
            variant="filled"
            size="m"
            icon="check"
            onPress={handleSave}
          />
        </View>
      </ScrollView>

      {/* Modal Add Ingredient */}
      <Modal visible={showIngModal} animationType={reduced ? 'fade' : 'slide'} transparent onRequestClose={() => setShowIngModal(false)}>
        <View style={styles.modalBackdrop}>
          {/* Le voile ferme la feuille ; il reste à côté du contenu pour que VoiceOver lise chaque élément. */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Fermer"
            style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]}
            onPress={() => setShowIngModal(false)}
          />
          <View
            style={[
              styles.modalContent,
              {
                backgroundColor: colors.surface,
                borderTopLeftRadius: shape.xl,
                borderTopRightRadius: shape.xl,
                padding: spacing[4],
                gap: spacing[3],
              },
            ]}
          >
            <Text accessibilityRole="header" style={[type.titleMedium, { color: colors.onSurface }]}>{ingEdit === null ? 'Ajouter un ingrédient' : 'Modifier l’ingrédient'}</Text>
            <ScrollView style={{ maxHeight: PICKER_MAX }}>
              <View style={[styles.wrap, { gap: spacing[1] }]}>
                {ALL_INGREDIENTS.map((id) => {
                  const ing = INGREDIENTS[id];
                  const sel = selectedIngId === id;
                  return (
                    <Chip
                      key={id}
                      label={ing.recipeName ?? ing.name}
                      selected={sel}
                      onPress={() => setSelectedIngId(id)}
                    />
                  );
                })}
              </View>
            </ScrollView>
            <View style={{ gap: spacing[1] }}>
              <Text style={[type.labelMedium, { color: colors.onSurfaceVariant }]}>
                Quantité ({INGREDIENTS[selectedIngId].unit === 'pc' ? 'pièces' : INGREDIENTS[selectedIngId].unit})
              </Text>
              <TextInput
                value={ingQty}
                onChangeText={setIngQty}
                keyboardType="numeric"
                placeholder="200"
                placeholderTextColor={colors.onSurfaceVariant}
                accessibilityLabel={`Quantité, en ${INGREDIENTS[selectedIngId].unit === 'pc' ? 'pièces' : INGREDIENTS[selectedIngId].unit}`}
                style={[
                  styles.input,
                  type.bodyLarge,
                  {
                    borderRadius: shape.md,
                    borderColor: colors.outline,
                    backgroundColor: colors.surfaceContainerLowest,
                    color: colors.onSurface,
                    paddingHorizontal: spacing[3],
                    height: FIELD_HEIGHT,
                  },
                ]}
              />
            </View>
            <View style={[styles.row, { justifyContent: 'flex-end', gap: spacing[2] }]}>
              <Button label="Annuler" variant="text" onPress={() => setShowIngModal(false)} />
              <Button label={ingEdit === null ? 'Ajouter' : 'Enregistrer'} variant="filled" onPress={handleAddIngredient} />
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Add Step */}
      <Modal visible={showStepModal} animationType={reduced ? 'fade' : 'slide'} transparent onRequestClose={() => setShowStepModal(false)}>
        <View style={styles.modalBackdrop}>
          {/* Le voile ferme la feuille ; il reste à côté du contenu pour que VoiceOver lise chaque élément. */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Fermer"
            style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]}
            onPress={() => setShowStepModal(false)}
          />
          <View
            style={[
              styles.modalContent,
              {
                backgroundColor: colors.surface,
                borderTopLeftRadius: shape.xl,
                borderTopRightRadius: shape.xl,
                padding: spacing[4],
                gap: spacing[3],
              },
            ]}
          >
            <Text accessibilityRole="header" style={[type.titleMedium, { color: colors.onSurface }]}>{stepEdit === null ? 'Ajouter une étape' : `Modifier l’étape ${stepEdit + 1}`}</Text>
            <TextInput
              value={stepText}
              onChangeText={setStepText}
              placeholder="Décris l’étape de préparation…"
              accessibilityLabel="Texte de l’étape"
              placeholderTextColor={colors.onSurfaceVariant}
              multiline
              style={[
                styles.input,
                type.bodyMedium,
                {
                  borderRadius: shape.md,
                  borderColor: colors.outline,
                  backgroundColor: colors.surfaceContainerLowest,
                  color: colors.onSurface,
                  padding: spacing[3],
                  minHeight: STEP_FIELD_MIN,
                },
              ]}
            />
            <View style={[styles.row, { justifyContent: 'flex-end', gap: spacing[2] }]}>
              <Button label="Annuler" variant="text" onPress={() => setShowStepModal(false)} />
              <Button label={stepEdit === null ? 'Ajouter' : 'Enregistrer'} variant="filled" onPress={handleAddStep} />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// Actions d'une ligne : modifier, monter, descendre, retirer. Pas de glisser-déposer : ces boutons marchent aussi
// au clavier et avec VoiceOver.
// Hors réorganisation : un appui sur la ligne la modifie, la croix la retire. En réorganisation (bouton « Réorganiser »
// de la section, comme le mode édition d'une liste iOS) : monter et descendre.
function RowActions({ name, first, last, reorder, onMove, onRemove }: {
  name: string;
  first: boolean;
  last: boolean;
  reorder: boolean;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
}) {
  if (!reorder) return <IconButton icon="close" label={`Retirer ${name}`} onPress={onRemove} />;
  return (
    <View style={styles.actions}>
      <IconButton icon="arrow-upward" label={`Monter ${name}`} disabled={first} onPress={() => onMove(-1)} />
      <IconButton icon="arrow-downward" label={`Descendre ${name}`} disabled={last} onPress={() => onMove(1)} />
    </View>
  );
}

const INK = '#1A1714'; // texte sur la carte pêche, en clair comme en sombre

const styles = StyleSheet.create({
  container: { flex: 1 },
  actions: { flexDirection: 'row', alignItems: 'center' },
  photoEmpty: { alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderStyle: 'dashed' },
  scroll: { flexGrow: 1 },
  input: { borderWidth: 1 },
  row: { flexDirection: 'row' },
  flex1: { flex: 1 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  listGroup: { overflow: 'hidden' },
  stepRow: { flexDirection: 'row', alignItems: 'flex-start' },
  stepBadge: { width: STEP_BADGE, height: STEP_BADGE, alignItems: 'center', justifyContent: 'center' },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end' },
  modalContent: { maxHeight: '80%' },
});
