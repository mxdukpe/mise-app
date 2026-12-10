import React, { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../../ThemeProvider';
import { AISLES, IngredientId, SHOPS } from '../../data/model';
import { useCatalog } from '../../features/catalog/CatalogProvider';
import { euro, parseNumber } from '../../features/format';
import { usePlanning } from '../../features/planning/planningStore';
import { Button } from '../ui/Button';
import { Sheet } from '../ui/Sheet';
import { useSnackbar } from '../ui/Snackbar';
import { SwitchRow } from '../ui/SwitchRow';
import { TextField } from '../ui/TextField';

const MAX_PRICE = 1000;
const INVALID = 'Entre un prix valide, par exemple 1,79';

type Props = {
  ingredientId: IngredientId | null;
  onClose: () => void;
  onApplied: (id: IngredientId) => void; // la ligne corrigée s'éclaire dans la liste
};

type Outcome = { kind: 'save'; price: number; keep: boolean } | { kind: 'revert' };

// Feuille « Modifier un prix » (10) : on saisit le prix de la ligne vu en rayon ; il est gardé pour les prochaines
// listes ou valable pour cette liste seulement. La correction s'applique une fois la feuille fermée, avec « Annuler ».
export function PriceSheet({ ingredientId, onClose, onApplied }: Props) {
  const { colors, type, shape, spacing } = useTheme();
  const { store, prices, setLinePrice, resetPrice, setOverrides } = useCatalog();
  const { shopping } = usePlanning();
  const { show } = useSnackbar();
  const [shownId, setShownId] = useState(ingredientId);
  const [typed, setTyped] = useState('');
  const [keep, setKeep] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const outcome = useRef<Outcome | null>(null);

  const item = shopping.items.find((i) => i.ingredientId === shownId);
  // Chaque ouverture repart du prix de la ligne, interrupteur « Garder » activé comme dans le prototype.
  if (ingredientId && ingredientId !== shownId) {
    const next = shopping.items.find((i) => i.ingredientId === ingredientId);
    setShownId(ingredientId);
    setTyped(next ? next.price.toFixed(2).replace('.', ',') : '');
    setKeep(true);
    setError(null);
  }

  const value = parseNumber(typed);
  const valid = value !== null && value > 0 && value < MAX_PRICE;
  const delta = item && valid ? value - item.price : 0;
  const up = delta > 0.004;
  const down = delta < -0.004;
  const notice =
    !up && !down
      ? 'Même prix que celui enregistré.'
      : `${up ? '+' : '−'}${euro(Math.abs(delta))} sur ce produit. Ton total passe à ${euro(shopping.total + delta)}.`;

  const save = () => {
    if (!valid) {
      setError(INVALID);
      return;
    }
    outcome.current = { kind: 'save', price: value, keep };
    onClose();
  };

  const dismissed = () => {
    const done = outcome.current;
    outcome.current = null;
    if (!done || !item) return;
    if (done.kind === 'revert') {
      resetPrice(item.ingredientId);
      show('Prix d’origine rétabli');
    } else {
      setLinePrice(item.ingredientId, done.price, item.packs, done.keep ? 'kept' : 'list');
      const previous = prices.overrides; // pour « Annuler »
      show(done.keep ? 'Prix enregistré · total recalculé' : 'Prix appliqué à cette liste seulement', {
        label: 'Annuler',
        onPress: () => {
          setOverrides(previous);
          onApplied(item.ingredientId);
          show('Prix précédent rétabli');
        },
      });
    }
    onApplied(item.ingredientId);
  };

  const fg = up ? colors.onWarningContainer : colors.onSecondaryContainer;
  return (
    <Sheet
      visible={!!ingredientId}
      onClose={onClose}
      onDismissed={dismissed}
      eyebrow={item ? `${SHOPS[item.shop]} · ${AISLES[item.aisle]}` : undefined}
      title={item ? `${item.name} ${item.qty}` : 'Modifier un prix'}
    >
      {item ? (
        <>
          <TextField
            label="Prix en rayon"
            value={typed}
            onChangeText={(t) => {
              setTyped(t);
              setError(null);
            }}
            large
            suffix="€"
            keyboardType="decimal-pad"
            autoFocus
            onSubmitEditing={save}
            support={`Prix enregistré : ${euro(item.price)}`}
            error={error}
          />
          {valid ? (
            <View
              accessibilityLiveRegion="polite"
              style={[
                styles.notice,
                { gap: spacing[2], paddingVertical: spacing[3], paddingHorizontal: spacing[4], borderRadius: shape.lg, backgroundColor: up ? colors.warningContainer : colors.secondaryContainer },
              ]}
            >
              <MaterialIcons name={up ? 'trending-up' : down ? 'trending-down' : 'check-circle'} size={24} color={fg} />
              <Text style={[type.bodyMedium, styles.flex, { color: fg }]}>{notice}</Text>
            </View>
          ) : null}
          <SwitchRow label="Garder ce prix pour les prochaines listes" support={`Uniquement pour ${SHOPS[item?.shop ?? store]}.`} value={keep} onChange={setKeep} />
          <View style={[styles.actions, { gap: spacing[2], paddingTop: spacing[2] }]}>
            {item.edited ? (
              <Button
                label="Prix d’origine"
                variant="text"
                size="m"
                onPress={() => {
                  outcome.current = { kind: 'revert' };
                  onClose();
                }}
              />
            ) : null}
            <Button label="Annuler" variant="text" size="m" onPress={onClose} />
            <Button label="Enregistrer" size="m" icon="check" disabled={!valid} onPress={save} />
          </View>
        </>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  notice: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', flexWrap: 'wrap' },
});
