import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Linking, Platform, Pressable, ScrollView, Share, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSQLiteContext } from 'expo-sqlite';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../../ThemeProvider';
import { ESTIMATED_FROM, SHOPS, STORES, StoreId, isEstimated } from '../../data/model';
import { resetLocalData } from '../../db/reset';
import { push } from '../../features/sync/sync';
import { askNotifications, notificationsAllowed, sendTestReminder } from '../../features/notifications/notifications';
import { useAuth } from '../../features/auth/AuthProvider';
import { useCatalog } from '../../features/catalog/CatalogProvider';
import { euro, listQty } from '../../features/format';
import { usePlanning } from '../../features/planning/planningStore';
import { NO_OVERRIDES, keptPrices } from '../../features/prices/prices';
import { useSettings } from '../../features/settings/SettingsProvider';
import { BUDGET, PORTIONS, PREFERENCES, ThemeMode, clampBudget, cleanPreference, stepBudget, stepPortions, toggleSlot, withStore } from '../../features/settings/settings';
import { SLOTS, SLOT_LABELS } from '../../features/planning/week';
import { BUDGET_PRESETS, PERIOD_LABELS, PER_PERIOD, Period, convertBudget } from '../../features/planning/period';
import { TextField } from '../../components/ui/TextField';
import { Button } from '../../components/ui/Button';
import { ButtonGroup } from '../../components/ui/ButtonGroup';
import { Chip } from '../../components/ui/Chip';
import { IconButton } from '../../components/ui/IconButton';
import { ListGroup } from '../../components/ui/ListGroup';
import { Sheet } from '../../components/ui/Sheet';
import { useSnackbar, useSnackbarAnchor } from '../../components/ui/Snackbar';
import { SwitchRow } from '../../components/ui/SwitchRow';
import { BODY_SCALE, TopAppBar } from '../../components/ui/TopAppBar';
import { IconName } from '../../components/ui/motion';
import { DEV_TOOLS, ForcedState, setForcedState, useForcedState } from '../../features/dev/forcedState';
import { GridPaper } from '../../components/ui/GridPaper';

const FORCED: { value: ForcedState | null; label: string }[] = [
  { value: null, label: 'Normal' },
  { value: 'loading', label: 'Chargement' },
  { value: 'empty', label: 'Vide' },
  { value: 'error', label: 'Erreur' },
  { value: 'offline', label: 'Hors ligne' },
];

type SheetKind = 'budget' | 'meals' | 'portions' | 'stores' | 'diet' | 'prices' | 'delete' | null;

// « Les 4 repas », ou la liste : « Midi, Dîner ».
const slotsText = (slots: readonly string[]) => (slots.length === SLOTS.length ? 'Les 4 repas' : SLOTS.filter((s) => slots.includes(s)).map((s) => SLOT_LABELS[s]).join(', '));

const THEMES: { value: ThemeMode; label: string }[] = [
  { value: 'light', label: 'Clair' },
  { value: 'system', label: 'Auto' },
  { value: 'dark', label: 'Sombre' },
];

// Chiffre en Fraunces 57/64 (display-large M3), comme le budget de l'onboarding : pas de token à cette taille.
const FIGURE = { fontSize: 57, lineHeight: 64 };
const ROW_MIN_HEIGHT = 56; // ligne de liste M3 à une ligne, comme SwitchRow

// Réglages (maquette 13), ouverts depuis Semaine : planification, rappels, thème et données.
// Chaque ligne de « Planification » ouvre une feuille ; un changement est enregistré tout de suite.
export default function ReglagesScreen() {
  const { colors, type, shape, spacing, size, mode, setMode } = useTheme();
  const forced = useForcedState();
  // Onglet : la snackbar s'affiche au-dessus de la barre de navigation.
  useSnackbarAnchor(size.navBar);
  const { show } = useSnackbar();
  const { settings, update } = useSettings();
  const { ingredients, recipes, prices, setOverrides } = useCatalog();
  const { plan, weekStart } = usePlanning();
  const db = useSQLiteContext();
  const { email, session, signOut, deleteAccount } = useAuth();
  const [busy, setBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  // Un rappel n'est « activé » que si iOS autorise les notifications de Mise.
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    notificationsAllowed().then(setAllowed).catch(() => setAllowed(false));
  }, []);
  const [sheet, setSheet] = useState<SheetKind>(null);
  // Message à afficher une fois la feuille fermée (la snackbar de l'écran, pas celle de la feuille).
  const [after, setAfter] = useState<string | null>(null);
  const [budgetText, setBudgetText] = useState('');
  const [newPref, setNewPref] = useState('');
  const [prefError, setPrefError] = useState<string | null>(null);

  if (!settings) return null;
  const corrected = keptPrices(prices.overrides);
  const myStores = settings.stores.map((s) => STORES[s]).join(', ');

  const period: Period = settings.period ?? 'week';
  const setBudget = (weeklyBudget: number) => {
    update((s) => ({ ...s, weeklyBudget }));
    AccessibilityInfo.announceForAccessibility(`${weeklyBudget} euros ${PER_PERIOD[period]}`);
  };
  // Passer de la semaine au mois convertit le budget au même rythme (40 € par semaine → 175 € par mois).
  const setPeriod = (next: Period) => {
    update((s) => ({ ...s, period: next, weeklyBudget: convertBudget(s.weeklyBudget, s.period ?? 'week', next) }));
    AccessibilityInfo.announceForAccessibility(next === 'month' ? 'Budget et courses au mois' : 'Budget et courses à la semaine');
  };
  const setPortions = (portions: number) => {
    update((s) => ({ ...s, portions }));
    AccessibilityInfo.announceForAccessibility(`${portions} portions`);
  };
  const toggleStore = (store: StoreId, on: boolean) => {
    const next = withStore(settings, store, on);
    if (!next) {
      show('Garde au moins un magasin pour calculer les prix');
      return;
    }
    update(() => next);
  };
  // Activer un rappel demande l'autorisation ; refusée, l'interrupteur reste coupé et on explique où l'activer.
  const needPermission = async () => {
    if (Platform.OS === 'web') {
      show('Les rappels marchent dans l’app sur ton téléphone, pas sur le web');
      return false;
    }
    const ok = await askNotifications();
    setAllowed(ok);
    if (!ok) show('Autorise les notifications de Mise dans les Réglages de l’iPhone', { label: 'Ouvrir', onPress: () => Linking.openSettings() });
    return ok;
  };
  const setReminder = async (key: 'sunday' | 'cooking', on: boolean) => {
    if (on && !(await needPermission())) return;
    update((s) => ({ ...s, notifications: { ...s.notifications, [key]: on } }));
  };
  const testReminder = async () => {
    if (!(await needPermission())) return;
    await sendTestReminder();
    show('Rappel test dans 5 secondes : tu peux quitter l’app');
  };

  const dismissed = () => {
    if (after) show(after);
    setAfter(null);
  };
  const close = (message?: string) => {
    if (message) setAfter(message);
    setSheet(null);
  };

  // Se déconnecter ou supprimer son compte vide les données du téléphone ; l'app repart sur l'écran Connexion.
  const clearLocal = () => resetLocalData(db);
  // Avant de se déconnecter : envoyer ce qui n'est pas encore parti, sinon ce serait perdu avec le téléphone vidé.
  const saveThenClear = async () => {
    if (session) await push(db, session.user.id).catch(() => {});
    await resetLocalData(db);
  };
  const confirmDelete = async () => {
    setBusy(true);
    setDeleteError(null);
    const { error } = await deleteAccount(clearLocal);
    setBusy(false);
    if (error) {
      setDeleteError(error);
      AccessibilityInfo.announceForAccessibility(error);
    }
  };

  // Export en JSON par la feuille de partage : réglages, recettes, prix corrigés et semaine en cours.
  const exportData = () => {
    const data = {
      app: 'Mise',
      exportedAt: new Date().toISOString(),
      settings,
      recipes,
      priceOverrides: prices.overrides,
      week: { weekStart, meals: plan.meals },
    };
    Share.share({ title: 'Mes données Mise', message: JSON.stringify(data, null, 2) }).catch(() => {});
  };

  return (
    <SafeAreaView edges={['top']} style={[styles.flex, { backgroundColor: colors.surface }]}>
      <GridPaper />
      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing[3], paddingBottom: spacing[8], gap: spacing[5] }}>
        <TopAppBar title="Réglages," accent="à ta sauce." />

        <Section title="Planification">
          <ListGroup>
            <SettingRow icon="savings" label="Budget" value={`${settings.weeklyBudget} € / ${period === 'month' ? 'mois' : 'sem.'}`} onPress={() => setSheet('budget')} />
            <SettingRow icon="restaurant" label="Repas planifiés" value={slotsText(settings.slots)} onPress={() => setSheet('meals')} />
            <SettingRow icon="group" label="Portions" value={String(settings.portions)} onPress={() => setSheet('portions')} />
            <SettingRow icon="storefront" label="Mes magasins" value={myStores} onPress={() => setSheet('stores')} />
            <SettingRow
              icon="eco"
              label="Préférences alimentaires"
              value={settings.preferences.length ? settings.preferences.join(', ') : 'Aucune'}
              onPress={() => setSheet('diet')}
            />
          </ListGroup>
        </Section>

        <Section title="Notifications">
          <ListGroup>
            <View style={[{ backgroundColor: colors.surfaceContainerLowest, paddingHorizontal: spacing[4], paddingVertical: spacing[1] }]}>
              <SwitchRow
                label="Rappel du dimanche"
                support="Planifie ta semaine à 18 h"
                value={settings.notifications.sunday && allowed}
                onChange={(on) => setReminder('sunday', on)}
              />
            </View>
            <View style={[{ backgroundColor: colors.surfaceContainerLowest, paddingHorizontal: spacing[4], paddingVertical: spacing[1] }]}>
              <SwitchRow
                label="Rappel avant de cuisiner"
                support="30 min avant le dîner"
                value={settings.notifications.cooking && allowed}
                onChange={(on) => setReminder('cooking', on)}
              />
            </View>
            <SettingRow icon="notifications-active" label="Envoyer un rappel test" onPress={testReminder} />
          </ListGroup>
        </Section>

        <Section title="Apparence">
          <ButtonGroup label="Thème" options={THEMES} value={mode} onChange={setMode} />
        </Section>

        <Section title="Données">
          <ListGroup>
            <SettingRow icon="edit-note" label="Prix que j’ai corrigés" value={String(corrected.length)} onPress={() => setSheet('prices')} />
            <SettingRow icon="download" label="Exporter mes données" onPress={exportData} />
          </ListGroup>
        </Section>

        {DEV_TOOLS ? (
          <Section title="Développement">
            <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyMedium, { color: colors.onSurfaceVariant, paddingHorizontal: spacing[1] }]}>
              Forcer l’état des écrans de données, pour les captures. Absent du build.
            </Text>
            <View accessibilityRole="radiogroup" accessibilityLabel="État forcé des écrans" style={[styles.forced, { gap: spacing[2] }]}>
              {FORCED.map((f) => (
                <Chip key={f.label} label={f.label} selected={forced === f.value} onPress={() => setForcedState(f.value)} />
              ))}
            </View>
          </Section>
        ) : null}

        <Section title="Compte">
          {email ? (
            <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyMedium, { color: colors.onSurfaceVariant, paddingHorizontal: spacing[1] }]}>
              Compte : {email}
            </Text>
          ) : null}
          <ListGroup>
            <SettingRow icon="logout" label="Se déconnecter" onPress={() => signOut(saveThenClear)} />
            <SettingRow
              icon="delete-forever"
              label="Supprimer mon compte"
              tone="error"
              onPress={() => {
                setDeleteError(null);
                setSheet('delete');
              }}
            />
          </ListGroup>
        </Section>
      </ScrollView>

      <Sheet
        visible={sheet === 'budget'}
        onClose={() => close()}
        onDismissed={dismissed}
        eyebrow="Planification"
        title="Budget et courses"
      >
        <ButtonGroup label="Période" options={(['week', 'month'] as const).map((p) => ({ value: p, label: PERIOD_LABELS[p] }))} value={period} onChange={setPeriod} />
        <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyMedium, { color: colors.onSurfaceVariant }]}>
          {period === 'month'
            ? 'Tu planifies les semaines du mois à l’avance, et ta liste de courses couvre tout le mois.'
            : 'Tu planifies ta semaine, et ta liste de courses couvre la semaine.'}
        </Text>
        <View style={[{ borderRadius: shape.lgPlus, gap: spacing[4], paddingVertical: spacing[5], paddingHorizontal: spacing[4], backgroundColor: colors.surfaceContainerLow }]}>
          <Stepper
            value={`${settings.weeklyBudget} €`}
            label={`Budget : ${settings.weeklyBudget} euros ${PER_PERIOD[period]}`}
            less={{ label: 'Diminuer de 5 euros', disabled: settings.weeklyBudget <= BUDGET.min, onPress: () => setBudget(stepBudget(settings.weeklyBudget, -1)) }}
            more={{ label: 'Augmenter de 5 euros', disabled: settings.weeklyBudget >= BUDGET.max, onPress: () => setBudget(stepBudget(settings.weeklyBudget, 1)) }}
          />
          <View style={[styles.chips, { gap: spacing[2] }]}>
            {BUDGET_PRESETS[period].map((b) => (
              <Chip key={b} label={`${b} €`} accessibilityLabel={`${b} euros`} selected={settings.weeklyBudget === b} onPress={() => setBudget(b)} />
            ))}
          </View>
        </View>
        <TextField
          label="Ou tape ton montant"
          value={budgetText}
          onChangeText={(t) => setBudgetText(t.replace(/[^0-9]/g, '').slice(0, 4))}
          suffix="€"
          keyboardType="number-pad"
          returnKeyType="done"
          support={`Entre ${BUDGET.min} et ${BUDGET.max} € ${PER_PERIOD[period]}`}
          onSubmitEditing={() => {
            const n = parseInt(budgetText, 10);
            if (Number.isFinite(n)) setBudget(clampBudget(n));
            setBudgetText('');
          }}
        />
        <Button
          label="Terminé"
          size="m"
          block
          onPress={() => {
            const n = parseInt(budgetText, 10);
            if (Number.isFinite(n)) setBudget(clampBudget(n));
            setBudgetText('');
            close();
          }}
        />
      </Sheet>

      <Sheet visible={sheet === 'meals'} onClose={() => close()} onDismissed={dismissed} eyebrow="Planification" title="Repas planifiés">
        <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyMedium, { color: colors.onSurfaceVariant }]}>
          Les repas que tu planifies chaque semaine. Les autres restent cachés dans Semaine.
        </Text>
        <View style={[styles.prefChips, { gap: spacing[2] }]}>
          {SLOTS.map((slot) => (
            <Chip
              key={slot}
              label={SLOT_LABELS[slot]}
              selected={settings.slots.includes(slot)}
              onPress={() => update((s) => ({ ...s, slots: toggleSlot(s.slots, slot) }))}
            />
          ))}
        </View>
        <Button label="Terminé" size="m" block onPress={() => close()} />
      </Sheet>

      <Sheet visible={sheet === 'portions'} onClose={() => close()} onDismissed={dismissed} eyebrow="Planification" title="Portions par repas">
        <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyMedium, { color: colors.onSurfaceVariant }]}>
          Toutes les recettes s’affichent pour ce nombre de portions : quantités, prix, liste de courses et budget de la semaine.
        </Text>
        <View style={[{ borderRadius: shape.lgPlus, paddingVertical: spacing[5], paddingHorizontal: spacing[4], backgroundColor: colors.surfaceContainerLow }]}>
          <Stepper
            value={String(settings.portions)}
            label={`${settings.portions} portions par repas`}
            less={{ label: 'Diminuer', disabled: settings.portions <= PORTIONS.min, onPress: () => setPortions(stepPortions(settings.portions, -1)) }}
            more={{ label: 'Augmenter', disabled: settings.portions >= PORTIONS.max, onPress: () => setPortions(stepPortions(settings.portions, 1)) }}
          />
        </View>
        <Button label="Terminé" size="m" block onPress={() => close()} />
      </Sheet>

      <Sheet visible={sheet === 'stores'} onClose={() => close()} onDismissed={dismissed} eyebrow="Planification" title="Mes magasins">
        {(Object.keys(STORES) as StoreId[]).map((id) => (
          <SwitchRow
            key={id}
            label={STORES[id]}
            support={isEstimated(id) ? `Prix estimés d’après ${STORES[ESTIMATED_FROM[id]!]}, à corriger en rayon` : 'Prix et ordre des rayons'}
            value={settings.stores.includes(id)}
            onChange={(on) => toggleStore(id, on)}
          />
        ))}
        <Button label="Terminé" size="m" block onPress={() => close()} />
      </Sheet>

      <Sheet visible={sheet === 'diet'} onClose={() => close()} onDismissed={dismissed} eyebrow="Planification" title="Préférences alimentaires">
        <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyMedium, { color: colors.onSurfaceVariant }]}>
          Végétarien, Riche en protéines et Plus léger guident « Planifier pour moi » et le choix d’une recette. Une préférence à toi
          (« Épicé ») fait passer d’abord les recettes qui ont l’étiquette du même nom.
        </Text>
        <View style={[styles.prefChips, { gap: spacing[2] }]}>
          {[...PREFERENCES, ...(settings.customPreferences ?? [])].map((p) => (
            <Chip
              key={p}
              label={p}
              selected={settings.preferences.includes(p)}
              onPress={() =>
                update((s) => ({ ...s, preferences: s.preferences.includes(p) ? s.preferences.filter((x) => x !== p) : [...s.preferences, p] }))
              }
            />
          ))}
        </View>
        <TextField
          label="Ajouter une préférence"
          value={newPref}
          onChangeText={(t) => {
            setNewPref(t);
            setPrefError(null);
          }}
          placeholder="Épicé, Sans fruits de mer…"
          returnKeyType="done"
          error={prefError}
          onSubmitEditing={() => {
            const all = [...PREFERENCES, ...(settings.customPreferences ?? [])];
            const label = cleanPreference(newPref, all);
            if (!label) {
              setPrefError(newPref.trim() ? 'Cette préférence est déjà dans la liste' : null);
              return;
            }
            update((s) => ({ ...s, customPreferences: [...(s.customPreferences ?? []), label], preferences: [...s.preferences, label] }));
            setNewPref('');
          }}
        />
        {(settings.customPreferences ?? []).length ? (
          <Button
            label="Retirer mes préférences ajoutées"
            variant="text"
            onPress={() =>
              update((s) => ({ ...s, preferences: s.preferences.filter((p) => !(s.customPreferences ?? []).includes(p)), customPreferences: [] }))
            }
          />
        ) : null}
        <Button label="Terminé" size="m" block onPress={() => close()} />
      </Sheet>

      <Sheet visible={sheet === 'delete'} onClose={() => !busy && close()} onDismissed={dismissed} eyebrow="Compte" title="Supprimer ton compte ?">
        <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyLarge, { color: colors.onSurfaceVariant }]}>
          Tes recettes, ton planning, tes prix et tes réglages seront supprimés, en ligne et sur ce téléphone. C’est définitif.
        </Text>
        {deleteError ? (
          <Text accessibilityLiveRegion="polite" maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyMedium, { color: colors.error }]}>
            {deleteError}
          </Text>
        ) : null}
        <View style={{ gap: spacing[2] }}>
          <Button label={busy ? 'Suppression…' : 'Supprimer mon compte'} testID="confirmer-suppression" variant="error" icon="delete-forever" size="m" block disabled={busy} onPress={confirmDelete} />
          <Button label="Annuler" variant="text" size="m" block disabled={busy} onPress={() => close()} />
        </View>
      </Sheet>

      <Sheet
        visible={sheet === 'prices'}
        onClose={() => close()}
        onDismissed={dismissed}
        eyebrow="Données"
        title="Prix que j’ai corrigés"
      >
        {corrected.length ? (
          <>
            <ListGroup>
              {corrected.map(({ store, id, price }) => (
                <View
                  key={`${store}:${id}`}
                  accessible
                  accessibilityLabel={`${ingredients[id]?.name ?? id}, ${SHOPS[store]}, ${euro(price)}`}
                  style={[styles.priceRow, { gap: spacing[3], paddingHorizontal: spacing[4], paddingVertical: spacing[2], backgroundColor: colors.surfaceContainerLowest }]}
                >
                  <View style={styles.flex}>
                    <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyLarge, { color: colors.onSurface }]}>{ingredients[id]?.name ?? id}</Text>
                    <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyMedium, { color: colors.onSurfaceVariant }]}>
                      {SHOPS[store]}
                      {ingredients[id] ? ` · ${listQty(ingredients[id], 1)}` : ''}
                    </Text>
                  </View>
                  <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.labelLarge, styles.num, { color: colors.onSurface }]}>{euro(price)}</Text>
                </View>
              ))}
            </ListGroup>
            <Button
              label="Revenir aux prix de base"
              variant="outlined"
              size="m"
              block
              onPress={() => {
                setOverrides(NO_OVERRIDES);
                close('Prix de base rétablis');
              }}
            />
          </>
        ) : (
          <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyMedium, { color: colors.onSurfaceVariant }]}>
            Aucun prix corrigé pour l’instant. Dans ta liste de courses, touche un prix pour le corriger en rayon.
          </Text>
        )}
      </Sheet>
    </SafeAreaView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const { colors, type, spacing } = useTheme();
  return (
    <View style={{ gap: spacing[2] }}>
      <Text maxFontSizeMultiplier={BODY_SCALE} accessibilityRole="header" style={[type.labelMedium, styles.upper, { color: colors.onSurfaceVariant, paddingHorizontal: spacing[1] }]}>
        {title}
      </Text>
      {children}
    </View>
  );
}

// Ligne de réglage : icône, libellé, valeur actuelle et chevron ; toute la ligne ouvre la feuille.
// En très grande taille de texte, la valeur passe sous le libellé, qui garde toute la largeur.
function SettingRow({ icon, label, value, tone, onPress }: { icon: IconName; label: string; value?: string; tone?: 'error'; onPress: () => void }) {
  const { colors, type, spacing } = useTheme();
  const stacked = useWindowDimensions().fontScale >= 1.5;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={value ? `${label} : ${value}` : label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          gap: spacing[4],
          minHeight: ROW_MIN_HEIGHT,
          paddingHorizontal: spacing[4],
          paddingVertical: spacing[2],
          backgroundColor: pressed ? colors.surfaceContainerHigh : colors.surfaceContainerLowest,
        },
      ]}
    >
      <MaterialIcons name={icon} size={24} color={tone === 'error' ? colors.error : colors.onSurfaceVariant} />
      <View style={[styles.flex, !stacked && styles.row, !stacked && { gap: spacing[4] }]}>
        <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyLarge, !stacked && styles.flex, { color: tone === 'error' ? colors.error : colors.onSurface }]}>{label}</Text>
        {value ? (
          <Text maxFontSizeMultiplier={BODY_SCALE} numberOfLines={stacked ? undefined : 1} style={[type.bodyMedium, !stacked && styles.value, { color: colors.onSurfaceVariant }]}>
            {value}
          </Text>
        ) : null}
      </View>
      <MaterialIcons name="chevron-right" size={24} color={colors.onSurfaceVariant} />
    </Pressable>
  );
}

type StepButton = { label: string; disabled: boolean; onPress: () => void };

function Stepper({ value, label, less, more }: { value: string; label: string; less: StepButton; more: StepButton }) {
  const { colors, type, fonts } = useTheme();
  return (
    <View style={styles.between}>
      <IconButton icon="remove" label={less.label} variant="tonal" disabled={less.disabled} onPress={less.onPress} />
      <Text accessible accessibilityLabel={label} maxFontSizeMultiplier={1.4} style={[type.displaySmall, FIGURE, styles.num, { fontFamily: fonts.display, color: colors.onSurface }]}>
        {value}
      </Text>
      <IconButton icon="add" label={more.label} variant="filled" disabled={more.disabled} onPress={more.onPress} />
    </View>
  );
}

const styles = StyleSheet.create({
  forced: { flexDirection: 'row', flexWrap: 'wrap' },
  flex: { flex: 1 },
  upper: { textTransform: 'uppercase' },
  row: { flexDirection: 'row', alignItems: 'center' },
  value: { flexShrink: 1, maxWidth: '45%' },
  chips: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap' },
  prefChips: { flexDirection: 'row', flexWrap: 'wrap' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  priceRow: { flexDirection: 'row', alignItems: 'center', minHeight: ROW_MIN_HEIGHT },
  num: { fontVariant: ['tabular-nums'] },
});
