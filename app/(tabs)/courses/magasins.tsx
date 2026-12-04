import React, { useCallback, useEffect, useState } from 'react';
import { AccessibilityInfo, Linking, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../../../ThemeProvider';
import { NearStore, StoreId } from '../../../data/model';
import { distance, walkMinutes } from '../../../features/format';
import { useSettings } from '../../../features/settings/SettingsProvider';
import { Point } from '../../../features/stores/geo';
import { useOffline } from '../../../features/sync/SyncProvider';
import { OfflineBanner } from '../../../components/ui/OfflineBanner';
import { setForcedState, useForcedState } from '../../../features/dev/forcedState';
import { storesService } from '../../../services/stores';
import { Button } from '../../../components/ui/Button';
import { Chip } from '../../../components/ui/Chip';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ExpressiveShape } from '../../../components/ui/ExpressiveShape';
import { LoadingIndicator } from '../../../components/ui/LoadingIndicator';
import { useSnackbar, useSnackbarAnchor } from '../../../components/ui/Snackbar';
import { StoreCard } from '../../../components/ui/StoreCard';
import { TextField } from '../../../components/ui/TextField';
import { BODY_SCALE, TopAppBar } from '../../../components/ui/TopAppBar';
import { StoreMap } from '../../../components/StoreMap';

type Status = 'checking' | 'ask' | 'city' | 'loading' | 'ready' | 'error';
type Search = { center: Point; city: string | null; stores: NearStore[] };

// Dernière recherche, gardée le temps de la session : rouvrir l'écran ne relance pas de requête.
let lastSearch: Search | null = null;

// Magasins proches (maquette 11) : position (ou ville), supermarchés réels d'OpenStreetMap à moins de 4 km,
// carte illustrée et liste triée par distance. « Faire mes courses ici » change le magasin de la liste.
export default function MagasinsScreen() {
  const { colors, type, shape, spacing, size } = useTheme();
  useSnackbarAnchor(size.navBar);
  const router = useRouter();
  const { show } = useSnackbar();
  const offline = useOffline();
  const forced = useForcedState();
  const { settings, update } = useSettings();
  const [status, setStatus] = useState<Status>(lastSearch ? 'ready' : 'checking');
  const [search, setSearch] = useState<Search | null>(lastSearch);
  const [denied, setDenied] = useState(false);
  const [city, setCity] = useState(lastSearch?.city ?? '');
  const [cityError, setCityError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'mine' | 'all'>('mine');
  const [listOnly, setListOnly] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  // Ce qui a échoué : la position du téléphone ou la recherche des magasins (détail affiché en développement).
  const [failure, setFailure] = useState<{ kind: 'position' | 'magasins'; detail: string } | null>(null);

  const myStores = (settings?.stores ?? []) as string[];
  const isMine = (brand: string) => myStores.includes(brand);

  const find = useCallback(async (center: Point, label: string | null) => {
    setStatus('loading');
    try {
      const stores = await storesService.nearby(center);
      lastSearch = { center, city: label, stores };
      setSearch(lastSearch);
      setSelected(null);
      setStatus('ready');
    } catch (e) {
      if (__DEV__) console.warn('[Magasins] recherche des magasins :', e);
      setFailure({ kind: 'magasins', detail: e instanceof Error ? e.message : String(e) });
      setStatus('error');
    }
  }, []);

  const locate = useCallback(async () => {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) {
      setDenied(true);
      setStatus('city');
      return;
    }
    setDenied(false);
    setStatus('loading');
    try {
      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      await find({ latitude: coords.latitude, longitude: coords.longitude }, null);
    } catch (e) {
      if (__DEV__) console.warn('[Magasins] position :', e);
      setFailure({ kind: 'position', detail: e instanceof Error ? e.message : String(e) });
      setStatus('error');
    }
  }, [find]);

  // À l'ouverture : position déjà autorisée → recherche directe ; jamais demandée → explication ; refusée → ville.
  useEffect(() => {
    if (lastSearch) return;
    Location.getForegroundPermissionsAsync()
      .then((p) => {
        if (p.granted) locate();
        else if (p.canAskAgain) setStatus('ask');
        else {
          setDenied(true);
          setStatus('city');
        }
      })
      .catch(() => setStatus('ask'));
  }, [locate]);

  const searchCity = async () => {
    const value = city.trim();
    if (!value) {
      setCityError('Indique une ville ou un code postal pour lancer la recherche.');
      return;
    }
    setCityError(null);
    setStatus('loading');
    try {
      const [place] = await Location.geocodeAsync(value);
      if (!place) {
        setStatus('city');
        setCityError('Ville introuvable. Vérifie l’orthographe ou essaie un code postal.');
        return;
      }
      await find({ latitude: place.latitude, longitude: place.longitude }, value);
    } catch (e) {
      if (__DEV__) console.warn('[Magasins] recherche de la ville :', e);
      setStatus('city');
      setCityError(
        'Recherche de la ville impossible. Réessaie, ou utilise ta position.' + (__DEV__ ? ` Détail : ${e instanceof Error ? e.message : String(e)}` : ''),
      );
    }
  };

  const shopHere = (s: NearStore) => {
    update((prev) => ({ ...prev, currentStore: s.brand as StoreId, homeStore: s.id }));
    setSelected(s.id);
    const message = `Ta liste suit maintenant les prix et les rayons de ${s.name}`;
    show(message);
    AccessibilityInfo.announceForAccessibility(message);
  };

  const route = (s: NearStore) => {
    if (s.latitude === undefined || s.longitude === undefined) return;
    const { latitude: lat, longitude: lon } = s;
    const url =
      Platform.OS === 'ios'
        ? `https://maps.apple.com/?daddr=${lat},${lon}&dirflg=w`
        : Platform.OS === 'android'
          ? `geo:0,0?q=${lat},${lon}(${encodeURIComponent(s.name)})`
          : `https://www.openstreetmap.org/directions?route=;${lat},${lon}`;
    Linking.openURL(url).catch(() => show('Impossible d’ouvrir l’itinéraire'));
  };

  // Magasin de la liste : celui choisi avec « Faire mes courses ici », sinon le plus proche de l'enseigne courante.
  // État forcé en développement (captures) : « vide » montre la recherche sans magasin.
  const stores = forced === 'empty' ? [] : (search?.stores ?? []);
  const homeId =
    stores.find((s) => s.id === settings?.homeStore && s.brand === settings?.currentStore)?.id ?? stores.find((s) => s.brand === settings?.currentStore)?.id ?? null;
  const shown = filter === 'all' ? stores : stores.filter((s) => isMine(s.brand));
  const mineCount = stores.filter((s) => isMine(s.brand)).length;
  // Hors ligne sans résultat déjà affiché : la recherche a besoin d'internet, on le dit tout de suite.
  const view: Status =
    forced === 'loading' || forced === 'error' ? forced : offline && !search && status !== 'city' && status !== 'checking' ? 'error' : status;
  const again = () => {
    setForcedState(null);
    if (search) find(search.center, search.city);
    else locate();
  };

  const subtitle =
    view === 'ready'
      ? `${filter === 'all' ? `${stores.length} supermarché${stores.length > 1 ? 's' : ''}` : `${mineCount} de tes magasins`} à moins de 4 km${search?.city ? ` de ${search.city}` : ''}`
      : 'Pour savoir où faire tes courses';

  let body: React.ReactNode;
  if (view === 'checking') {
    body = null;
  } else if (view === 'ask') {
    body = (
      <View style={[styles.centered, { gap: spacing[3], paddingVertical: spacing[4], paddingHorizontal: spacing[2] }]}>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <ExpressiveShape name="sunny" size={96} tone="tertiary" />
        </View>
        <Text accessibilityRole="header" maxFontSizeMultiplier={BODY_SCALE} style={[type.headlineSmall, styles.text, { color: colors.onSurface }]}>
          Trouve les supermarchés autour de toi
        </Text>
        <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyMedium, styles.text, { color: colors.onSurfaceVariant }]}>
          Mise utilise ta position le temps de la recherche, arrondie à 100 m. Elle n’est pas enregistrée.
        </Text>
        <Button label="Utiliser ma position" icon="near-me" size="m" onPress={locate} />
        <Button label="Saisir une ville à la place" variant="text" onPress={() => setStatus('city')} />
      </View>
    );
  } else if (view === 'city') {
    body = (
      <View style={{ gap: spacing[4] }}>
        {denied ? (
          <View style={[styles.row, { gap: spacing[2], paddingVertical: spacing[3], paddingHorizontal: spacing[4], borderRadius: shape.lg, backgroundColor: colors.warningContainer }]}>
            <MaterialIcons name="info" size={24} color={colors.onWarningContainer} />
            <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyMedium, styles.flex, { color: colors.onWarningContainer }]}>
              Sans accès à ta position, indique une ville ou un code postal.
            </Text>
          </View>
        ) : null}
        <TextField
          label="Ville ou code postal"
          value={city}
          onChangeText={setCity}
          placeholder="Ex. Cergy ou 95000"
          autoFocus
          returnKeyType="search"
          onSubmitEditing={searchCity}
          error={cityError}
        />
        <View style={styles.start}>
          <Button label="Rechercher" icon="search" size="m" onPress={searchCity} />
        </View>
      </View>
    );
  } else if (view === 'loading') {
    body = (
      <View style={[styles.centered, { gap: spacing[3], paddingVertical: spacing[12] }]}>
        <LoadingIndicator label="Recherche des magasins" />
        <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodyMedium, { color: colors.onSurfaceVariant }]}>
          Recherche des supermarchés autour de toi…
        </Text>
        <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodySmall, styles.text, { color: colors.onSurfaceVariant }]}>
          La première recherche d’un quartier peut prendre jusqu’à une minute.
        </Text>
      </View>
    );
  } else if (view === 'error') {
    body = offline && forced !== 'error' ? (
      <EmptyState
        title="Pas de réseau"
        text="La recherche des magasins a besoin d’internet. Ta liste de courses, elle, marche hors ligne."
        action={{ label: 'Réessayer', icon: 'refresh', onPress: again }}
      />
    ) : (
      <EmptyState
        tone="error"
        title={failure?.kind === 'position' ? 'Position introuvable' : 'Recherche impossible'}
        text={
          (failure?.kind === 'position'
            ? 'Ton téléphone n’a pas donné ta position. Vérifie que le service de localisation est activé, ou saisis une ville.'
            : 'Le service OpenStreetMap ne répond pas. Réessaie dans un instant.') + (__DEV__ && failure ? `\n\nDétail : ${failure.detail}` : '')
        }
        action={{ label: 'Réessayer', icon: 'refresh', onPress: again }}
        secondary={{ label: 'Saisir une ville', onPress: () => setStatus('city') }}
      />
    );
  } else {
    body = (
      <View style={{ gap: spacing[4] }}>
        <OfflineBanner />
        {listOnly ? null : (
          <StoreMap stores={shown} mine={isMine} selected={selected} onSelect={(id) => setSelected((cur) => (cur === id ? null : id))} onLocate={locate} />
        )}
        <View accessibilityRole="radiogroup" accessibilityLabel="Filtrer les magasins" style={[styles.row, { gap: spacing[2] }]}>
          <Chip label="Mes magasins" selected={filter === 'mine'} onPress={() => setFilter('mine')} icon="check" />
          <Chip label="Toutes les enseignes" selected={filter === 'all'} onPress={() => setFilter('all')} icon="store" />
        </View>
        {shown.length ? (
          <View style={{ gap: spacing[2] }}>
            {shown.map((s) => (
              <StoreCard
                key={s.id}
                name={s.name}
                address={s.address}
                distance={distance(s.distance)}
                walkMinutes={walkMinutes(s.distance)}
                open={s.open}
                mine={isMine(s.brand)}
                current={s.id === homeId}
                selected={s.id === selected}
                onSelect={() => setSelected((cur) => (cur === s.id ? null : s.id))}
                onShopHere={() => shopHere(s)}
                onRoute={() => route(s)}
              />
            ))}
          </View>
        ) : (
          <EmptyState
            title={filter === 'mine' ? 'Aucun de tes magasins par ici' : 'Aucun supermarché par ici'}
            text={filter === 'mine' ? 'Pas d’Aldi ni d’Auchan à moins de 4 km. Regarde les autres enseignes.' : 'OpenStreetMap ne connaît pas de supermarché à moins de 4 km.'}
            action={filter === 'mine' ? { label: 'Toutes les enseignes', icon: 'store', onPress: () => setFilter('all') } : { label: 'Saisir une ville', icon: 'search', onPress: () => setStatus('city') }}
          />
        )}
        <Text maxFontSizeMultiplier={BODY_SCALE} style={[type.bodySmall, styles.text, { color: colors.onSurfaceVariant }]}>
          Données magasins © contributeurs OpenStreetMap
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={[styles.flex, { backgroundColor: colors.surface }]}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, paddingHorizontal: spacing[3], paddingBottom: spacing[8], gap: spacing[4] }}>
        <TopAppBar
          title="Magasins proches"
          subtitle={subtitle}
          onBack={() => router.back()}
          actions={view === 'ready' ? [{ icon: listOnly ? 'map' : 'list', label: listOnly ? 'Afficher la carte' : 'Afficher en liste', onPress: () => setListOnly((v) => !v) }] : []}
        />
        {body}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  centered: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  text: { textAlign: 'center' },
  start: { alignItems: 'flex-start' },
});
