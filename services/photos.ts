import * as ImagePicker from 'expo-image-picker';
import { supabase } from './supabase';

// Photo d'une recette : choisie dans la galerie ou prise avec l'appareil, puis envoyée dans le seau « recipe-photos »
// de Supabase, dans le dossier du compte. La recette garde l'adresse publique de la photo : elle s'affiche sur tous
// les appareils du compte, comme sur le web.
export class PhotoError extends Error {}

const BUCKET = 'recipe-photos';
const OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [4, 3], quality: 0.7 };

export type PickedPhoto = { uri: string; mimeType: string };

// null : la personne a fermé la galerie ou l'appareil sans choisir.
export async function pickPhoto(source: 'library' | 'camera'): Promise<PickedPhoto | null> {
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) throw new PhotoError('Autorise l’appareil photo pour Mise dans les réglages du téléphone.');
  }
  const result = source === 'camera' ? await ImagePicker.launchCameraAsync(OPTIONS) : await ImagePicker.launchImageLibraryAsync(OPTIONS);
  if (result.canceled || !result.assets[0]) return null;
  const asset = result.assets[0];
  return { uri: asset.uri, mimeType: asset.mimeType ?? 'image/jpeg' };
}

const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

export async function uploadPhoto(photo: PickedPhoto): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId) throw new PhotoError('Connecte-toi pour ajouter une photo.');
  const mime = EXT[photo.mimeType] ? photo.mimeType : 'image/jpeg';
  let body: ArrayBuffer;
  try {
    body = await (await fetch(photo.uri)).arrayBuffer();
  } catch {
    throw new PhotoError('Photo illisible. Choisis-en une autre.');
  }
  if (body.byteLength > 5 * 1024 * 1024) throw new PhotoError('Photo trop lourde (5 Mo maximum). Choisis-en une autre.');
  const path = `${userId}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${EXT[mime]}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, body, { contentType: mime, upsert: false });
  if (error) throw new PhotoError('Envoi de la photo impossible. Vérifie ta connexion et réessaie.');
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}
