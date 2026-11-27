import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import { supabaseClient } from '../auth/supabase';
import type { PhotoStore } from '../files/photoStore';

const CHAT_PHOTOS_BUCKET = 'chat-photos';
const SIGNED_URL_TTL_SECONDS = 120;
const BASE64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export interface ChatPhotoCloudStore {
  uploadChatPhoto(params: {
    userId: string;
    conversationId: string;
    messageId: string;
    localUri: string;
  }): Promise<string | null>;
  downloadChatPhotoToLocal(params: {
    cloudPath: string;
    photoStore: PhotoStore;
  }): Promise<string | null>;
}

function base64ToUint8Array(base64: string): Uint8Array {
  const clean = base64.replace(/[\r\n\s]/g, '');
  if (clean.length === 0 || clean.length % 4 !== 0) {
    throw new Error('Invalid base64 image payload');
  }
  const padding = clean.endsWith('==') ? 2 : clean.endsWith('=') ? 1 : 0;
  const out = new Uint8Array((clean.length * 3) / 4 - padding);
  let outIdx = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const c0 = BASE64_ALPHABET.indexOf(clean[i]);
    const c1 = BASE64_ALPHABET.indexOf(clean[i + 1]);
    const c2 = clean[i + 2] === '=' ? 0 : BASE64_ALPHABET.indexOf(clean[i + 2]);
    const c3 = clean[i + 3] === '=' ? 0 : BASE64_ALPHABET.indexOf(clean[i + 3]);
    if (c0 < 0 || c1 < 0 || c2 < 0 || c3 < 0) {
      throw new Error('Invalid base64 image payload');
    }
    const n = (c0 << 18) | (c1 << 12) | (c2 << 6) | c3;
    out[outIdx++] = (n >> 16) & 0xff;
    if (clean[i + 2] !== '=') out[outIdx++] = (n >> 8) & 0xff;
    if (clean[i + 3] !== '=') out[outIdx++] = n & 0xff;
  }
  return out;
}

function formatForMime(mime: string): { ext: 'jpg' | 'png' | 'webp'; contentType: string } {
  const lower = mime.toLowerCase();
  if (lower === 'image/png') return { ext: 'png', contentType: 'image/png' };
  if (lower === 'image/webp') return { ext: 'webp', contentType: 'image/webp' };
  return { ext: 'jpg', contentType: 'image/jpeg' };
}

function formatForUri(uri: string): { ext: 'jpg' | 'png' | 'webp'; contentType: string } {
  const cleanPath = uri.split(/[?#]/, 1)[0];
  const match = cleanPath.match(/\.([a-z0-9]{1,5})$/i);
  const rawExt = match?.[1].toLowerCase();
  if (rawExt === 'png') return { ext: 'png', contentType: 'image/png' };
  if (rawExt === 'webp') return { ext: 'webp', contentType: 'image/webp' };
  return { ext: 'jpg', contentType: 'image/jpeg' };
}

async function readLocalPhotoBytes(
  localUri: string,
): Promise<{ bytes: Uint8Array; ext: 'jpg' | 'png' | 'webp'; contentType: string } | null> {
  if (localUri.startsWith('data:')) {
    const match = localUri.match(/^data:(image\/[a-z0-9+.-]+);base64,(.+)$/i);
    if (match) {
      const { ext, contentType } = formatForMime(match[1]);
      return { bytes: base64ToUint8Array(match[2]), ext, contentType };
    }
  }

  const { ext, contentType } = formatForUri(localUri);
  if (
    Platform.OS === 'web' ||
    localUri.startsWith('blob:') ||
    localUri.startsWith('http://') ||
    localUri.startsWith('https://') ||
    localUri.startsWith('data:')
  ) {
    const response = await fetch(localUri);
    if (!response.ok) return null;
    const buffer = await response.arrayBuffer();
    return { bytes: new Uint8Array(buffer), ext, contentType };
  }

  const base64 = await FileSystem.readAsStringAsync(localUri, { encoding: 'base64' });
  return { bytes: base64ToUint8Array(base64), ext, contentType };
}

/**
 * Uploads a local chat photo attachment to the private `chat-photos` Supabase
 * Storage bucket under `${userId}/${conversationId}/${messageId}.${ext}`.
 * Returns `null` when Supabase is unconfigured (offline/test) or when the local
 * photo cannot be read. Throws on transient Storage upload failures so the
 * sync drain can schedule a retry.
 */
export async function uploadChatPhoto(params: {
  userId: string;
  conversationId: string;
  messageId: string;
  localUri: string;
}): Promise<string | null> {
  const supabase = supabaseClient();
  if (!supabase || !params.localUri.trim()) return null;

  let payload: { bytes: Uint8Array; ext: 'jpg' | 'png' | 'webp'; contentType: string } | null = null;
  try {
    payload = await readLocalPhotoBytes(params.localUri);
  } catch {
    return null;
  }
  if (!payload || payload.bytes.length === 0) return null;

  const objectPath = `${params.userId}/${params.conversationId}/${params.messageId}.${payload.ext}`;
  const { error } = await supabase.storage
    .from(CHAT_PHOTOS_BUCKET)
    .upload(objectPath, payload.bytes, {
      contentType: payload.contentType,
      upsert: true,
    });

  if (error) {
    throw new Error(error.message ?? 'Chat photo upload failed');
  }
  return objectPath;
}

/**
 * Generates a short-lived signed URL for a private `chat-photos` object and
 * copies it into app-owned local storage via `photoStore.copyToOwned`.
 */
export async function downloadChatPhotoToLocal(params: {
  cloudPath: string;
  photoStore: PhotoStore;
}): Promise<string | null> {
  const supabase = supabaseClient();
  if (!supabase || !params.cloudPath.trim()) return null;

  try {
    const { data, error } = await supabase.storage
      .from(CHAT_PHOTOS_BUCKET)
      .createSignedUrl(params.cloudPath, SIGNED_URL_TTL_SECONDS);

    if (error || !data?.signedUrl) return null;

    if (
      Platform.OS !== 'web' &&
      typeof FileSystem.downloadAsync === 'function' &&
      FileSystem.cacheDirectory
    ) {
      const { ext } = formatForUri(params.cloudPath);
      const tempUri = `${FileSystem.cacheDirectory}chat-photo-${Date.now()}-${Math.floor(Math.random() * 10000)}.${ext}`;
      try {
        const downloaded = await FileSystem.downloadAsync(data.signedUrl, tempUri);
        if (downloaded.status < 200 || downloaded.status >= 300) return null;
        return await params.photoStore.copyToOwned(downloaded.uri);
      } finally {
        await FileSystem.deleteAsync(tempUri, { idempotent: true }).catch(() => {});
      }
    }

    return await params.photoStore.copyToOwned(data.signedUrl);
  } catch {
    return null;
  }
}

export const chatPhotoCloudStore: ChatPhotoCloudStore = {
  uploadChatPhoto,
  downloadChatPhotoToLocal,
};
