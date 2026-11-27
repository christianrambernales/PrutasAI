import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';

export type AllowedChatImageMimeType = 'image/jpeg' | 'image/png' | 'image/webp';

export interface EncodedChatImage {
  mimeType: AllowedChatImageMimeType;
  data: string;
}

/** 1.5 MiB binary limit matching the server's 2 MiB base64 payload limit. */
export const MAX_CHAT_IMAGE_BYTES = 1_572_864;
export const MAX_CHAT_IMAGE_BASE64_LENGTH = 2_097_152;

const BASE64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function normalizeMimeType(raw: string): AllowedChatImageMimeType | null {
  const lower = raw.trim().toLowerCase();
  if (lower === 'image/jpeg' || lower === 'image/jpg') return 'image/jpeg';
  if (lower === 'image/png') return 'image/png';
  if (lower === 'image/webp') return 'image/webp';
  return null;
}

function mimeFromUri(uri: string): AllowedChatImageMimeType {
  const cleanPath = uri.split(/[?#]/, 1)[0];
  const match = cleanPath.match(/\.([a-z0-9]{1,5})$/i);
  const ext = match?.[1].toLowerCase();
  if (!ext || ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  throw new Error(`Unsupported image format: .${ext}`);
}

function estimateDecodedBytes(base64: string): number {
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.floor((base64.length * 3) / 4) - padding;
}

function bytesToBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const has1 = i + 1 < bytes.length;
    const has2 = i + 2 < bytes.length;
    const b1 = has1 ? bytes[i + 1] : 0;
    const b2 = has2 ? bytes[i + 2] : 0;
    const n = (b0 << 16) | (b1 << 8) | b2;
    out += BASE64_ALPHABET[(n >> 18) & 0x3f];
    out += BASE64_ALPHABET[(n >> 12) & 0x3f];
    out += has1 ? BASE64_ALPHABET[(n >> 6) & 0x3f] : '=';
    out += has2 ? BASE64_ALPHABET[n & 0x3f] : '=';
  }
  return out;
}

function validateBase64Payload(
  mimeType: AllowedChatImageMimeType,
  rawBase64: string,
): EncodedChatImage {
  const clean = rawBase64.replace(/[\r\n\s]/g, '');
  if (!clean) {
    throw new Error('Selected image is empty.');
  }
  if (
    clean.length > MAX_CHAT_IMAGE_BASE64_LENGTH ||
    estimateDecodedBytes(clean) > MAX_CHAT_IMAGE_BYTES
  ) {
    throw new Error('Image exceeds the 1.5 MB limit.');
  }
  return { mimeType, data: clean };
}

/**
 * Converts a local `file://` URI or `data:image/...;base64,...` URI into the
 * `{ mimeType, data }` object expected by `POST /api/v1/assistant`, rejecting
 * unsupported formats or payloads larger than 1.5 MB.
 */
export async function encodeChatImageUri(uri: string): Promise<EncodedChatImage> {
  const trimmed = uri.trim();
  if (!trimmed) {
    throw new Error('Missing image URI.');
  }

  if (trimmed.startsWith('data:')) {
    const match = trimmed.match(/^data:(image\/[a-z0-9+.-]+);base64,(.+)$/i);
    if (!match) {
      throw new Error('Invalid data URI image.');
    }
    const mimeType = normalizeMimeType(match[1]);
    if (!mimeType) {
      throw new Error(`Unsupported image format: ${match[1]}`);
    }
    return validateBase64Payload(mimeType, match[2]);
  }

  if (
    Platform.OS === 'web' ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://')
  ) {
    const response = await fetch(trimmed);
    if (!response.ok) {
      throw new Error('Could not read the selected image.');
    }
    const contentType = response.headers?.get?.('content-type') ?? '';
    const mimeType = contentType ? normalizeMimeType(contentType.split(';', 1)[0]) : mimeFromUri(trimmed);
    if (!mimeType) {
      throw new Error(`Unsupported image format: ${contentType}`);
    }
    const buffer = await response.arrayBuffer();
    if (buffer.byteLength > MAX_CHAT_IMAGE_BYTES) {
      throw new Error('Image exceeds the 1.5 MB limit.');
    }
    return validateBase64Payload(mimeType, bytesToBase64(new Uint8Array(buffer)));
  }

  const mimeType = mimeFromUri(trimmed);
  if (typeof FileSystem.getInfoAsync === 'function') {
    const info = await FileSystem.getInfoAsync(trimmed);
    const size = (info as { exists?: boolean; size?: number }).size;
    if (typeof size === 'number' && size > MAX_CHAT_IMAGE_BYTES) {
      throw new Error('Image exceeds the 1.5 MB limit.');
    }
  }

  const base64 = await FileSystem.readAsStringAsync(trimmed, { encoding: 'base64' });
  return validateBase64Payload(mimeType, base64);
}
