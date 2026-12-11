import React, { useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../ThemeProvider';
import { Recipe, Slot } from '../../data/model';
import { useCatalog } from '../../features/catalog/CatalogProvider';
import { euro } from '../../features/format';
import { usePlanning } from '../../features/planning/planningStore';
import { SLOT_LABELS, dayTitle, fromWeekKey } from '../../features/planning/week';
import { rankRecipes } from '../../features/settings/preferences';
import { useSettings } from '../../features/settings/SettingsProvider';
import { Chip } from '../ui/Chip';
import { RecipeCard } from '../ui/RecipeCard';
import { SearchBar } from '../ui/SearchBar';
import { Sheet } from '../ui/Sheet';
import { useSnackbar } from '../ui/Snackbar';

const TAGS = [
  { tag: 'rapide', label: 'Rapide' },
  { tag: 'pas cher', label: 'Pas cher' },
  { tag: 'batch', label: 'Batch' },
  { tag: 'végé', label: 'Végé' },
  { tag: 'protéiné', label: 'Protéiné' },
  { tag: 'léger', label: 'Léger' },
];

export type SlotTarget = { day: number; slot: Slot };

type Props = { target: SlotTarget | null; onClose: () => void; onChosen?: (target: SlotTarget) => void };

// Feuille « Choisir une recette » (06) : recherche par nom, étiquettes cumulables, reste du budget.
// La recette est placée une fois la feuille fermée, puis une snackbar confirme le prix de la portion.
export function PickRecipeSheet({ target, onClose, onChosen }: Props) {
  const { colors, type, spacing } = useTheme();
  const { recipes, portionCost } = useCatalog();
  const { settings } = useSettings();
  const { assign, weekCost, weeklyBudget, weekStart, portions } = usePlanning();
  const { show } = useSnackbar();
  const [shown, setShown] = useState<SlotTarget | null>(target);
  const [query, setQuery] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const chosen = useRef<Recipe | null>(null);

  // La feuille garde son créneau pendant qu'elle se referme ; chaque ouverture repart d'une recherche vide.
  if (target && target !== shown) {
    setShown(target);
    setQuery('');
    setTags([]);
  }

  const q = query.trim().toLowerCase();
  // Les recettes faites pour ce repas d'abord (petit-déj, goûter), puis les préférences des réglages : végétarien écarte
  // les autres recettes, protéines et léger passent devant.
  const list = rankRecipes(recipes, settings?.preferences ?? [], shown?.slot).filter(
    (r) => tags.every((t) => r.tags.includes(t)) && (!q || r.name.toLowerCase().includes(q)),
  );

  const dismissed = () => {
    const recipe = chosen.current;
    chosen.current = null;
    if (!recipe || !shown) return;
    assign(shown.day, shown.slot, recipe.id);
    onChosen?.(shown);
    show(`Repas ajouté : ${recipe.name} · ${euro(portionCost(recipe))} la portion`);
  };

  return (
    <Sheet
      visible={!!target}
      onClose={onClose}
      onDismissed={dismissed}
      eyebrow={shown ? `${dayTitle(fromWeekKey(weekStart), shown.day)} · ${SLOT_LABELS[shown.slot]}` : undefined}
      title="Choisir une recette"
    >
      <SearchBar value={query} onChangeText={setQuery} placeholder="Rechercher une recette" label="Rechercher une recette" />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        accessibilityLabel="Filtrer les recettes"
        contentContainerStyle={{ gap: spacing[2] }}
      >
        {TAGS.map(({ tag, label }) => (
          <Chip
            key={tag}
            label={label}
            selected={tags.includes(tag)}
            onPress={() => setTags(tags.includes(tag) ? tags.filter((t) => t !== tag) : [...tags, tag])}
          />
        ))}
      </ScrollView>
      <View style={styles.between}>
        <Text style={[type.bodyMedium, styles.num, { color: colors.onSurfaceVariant }]}>Reste dans le budget : {euro(weeklyBudget - weekCost)}</Text>
        <Text style={[type.bodyMedium, { color: colors.onSurfaceVariant }]}>
          {list.length} {list.length > 1 ? 'recettes' : 'recette'}
        </Text>
      </View>
      <View style={{ gap: spacing[2] }}>
        {list.length ? (
          list.map((r, i) => (
            <RecipeCard
              key={r.id}
              recipe={r}
              cost={portionCost(r)}
              portions={portions}
              index={i}
              hint="Place cette recette dans le créneau"
              onPress={() => {
                chosen.current = r;
                onClose();
              }}
            />
          ))
        ) : (
          <Text style={[type.bodyMedium, styles.empty, { color: colors.onSurfaceVariant, paddingVertical: spacing[6] }]}>
            Aucune recette ne correspond. Essaie un autre mot ou retire le filtre.
          </Text>
        )}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  between: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap' },
  num: { fontVariant: ['tabular-nums'] },
  empty: { textAlign: 'center' },
});
