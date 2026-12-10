import { Platform } from 'react-native';
import * as Location from 'expo-location';
import { Point } from '../features/stores/geo';

// Position de l'appareil pour l'écran Magasins proches.
// Sur le web, on parle directement au navigateur : Safari sur iPhone n'a pas l'API « permissions » pour la position,
// et c'est l'appel à getCurrentPosition, lancé par un appui, qui affiche sa demande d'autorisation.
export type PositionResult = { ok: true; point: Point } | { ok: false; reason: 'denied' | 'unavailable'; detail: string };

export type PermissionState = 'granted' | 'ask' | 'denied';

export async function positionPermission(): Promise<PermissionState> {
  if (Platform.OS === 'web') {
    try {
      const status = await navigator.permissions?.query({ name: 'geolocation' as PermissionName });
      if (status?.state === 'granted') return 'granted';
      if (status?.state === 'denied') return 'denied';
    } catch {
      // Pas d'API permissions (Safari) : on demandera au premier appui.
    }
    return 'ask';
  }
  const p = await Location.getForegroundPermissionsAsync();
  if (p.granted) return 'granted';
  return p.canAskAgain ? 'ask' : 'denied';
}

function webPosition(): Promise<PositionResult> {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      resolve({ ok: false, reason: 'unavailable', detail: 'Ce navigateur ne donne pas la position' });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ ok: true, point: { latitude: pos.coords.latitude, longitude: pos.coords.longitude } }),
      (err) => resolve({ ok: false, reason: err.code === 1 ? 'denied' : 'unavailable', detail: err.message }),
      { enableHighAccuracy: false, timeout: 15_000, maximumAge: 5 * 60_000 },
    );
  });
}

export async function currentPosition(): Promise<PositionResult> {
  if (Platform.OS === 'web') return webPosition();
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) return { ok: false, reason: 'denied', detail: 'Autorisation refusée' };
  try {
    const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    return { ok: true, point: { latitude: coords.latitude, longitude: coords.longitude } };
  } catch (e) {
    return { ok: false, reason: 'unavailable', detail: e instanceof Error ? e.message : String(e) };
  }
}
