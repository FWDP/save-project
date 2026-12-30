import AsyncStorage from '@react-native-async-storage/async-storage';
import { getRandomBytes } from 'expo-crypto';
import { gcm } from '@noble/ciphers/aes';
import { utf8ToBytes, bytesToUtf8, bytesToHex, hexToBytes, concatBytes } from '@noble/ciphers/utils';
import { Platform } from 'react-native';

// Encryption-at-rest for durable local financial data. AES-256-GCM with a
// per-install random key. The key lives in the platform secure enclave on
// native (SecureStore) and in localStorage on web — the web key protects
// against offline disk inspection but is NOT a defense against XSS.
//
// All byte/string/base64 conversions use audited pure-JS helpers (no
// TextEncoder/TextDecoder/btoa/atob) so this runs identically on Hermes/native,
// web, and Node without relying on engine-specific globals.
const KEY_STORAGE = 'save.finances.key';
const PREFIX = 'enc:v1:';
const KEY_BYTES = 32;
const IV_BYTES = 12;

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
export function toBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = bytes[i + 1];
    const b2 = bytes[i + 2];
    out += B64[b0 >> 2];
    out += B64[((b0 & 3) << 4) | ((b1 ?? 0) >> 4)];
    out += b1 === undefined ? '=' : B64[((b1 & 15) << 2) | ((b2 ?? 0) >> 6)];
    out += b2 === undefined ? '=' : B64[b2 & 63];
  }
  return out;
}
function fromBase64(value: string): Uint8Array {
  const clean = value.replace(/=+$/, '');
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const ch of clean) {
    const idx = B64.indexOf(ch);
    if (idx < 0) continue;
    buffer = (buffer << 6) | idx;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 0xff);
    }
  }
  return new Uint8Array(bytes);
}

async function readStoredKey(): Promise<string | null> {
  if (Platform.OS === 'web') {
    if (typeof window === 'undefined')
      throw new Error('Encrypted financial storage is only available in the browser.');
    return window.localStorage.getItem(KEY_STORAGE);
  }
  const SecureStore = await import('expo-secure-store');
  return SecureStore.getItemAsync(KEY_STORAGE);
}

async function writeStoredKey(hex: string): Promise<void> {
  if (Platform.OS === 'web') {
    window.localStorage.setItem(KEY_STORAGE, hex);
    return;
  }
  const SecureStore = await import('expo-secure-store');
  await SecureStore.setItemAsync(KEY_STORAGE, hex, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

async function loadKey(): Promise<Uint8Array> {
  const existing = await readStoredKey();
  if (existing && existing.length === KEY_BYTES * 2) return hexToBytes(existing);
  const key = getRandomBytes(KEY_BYTES);
  await writeStoredKey(bytesToHex(key));
  return key;
}

let keyPromise: Promise<Uint8Array> | null = null;
function getKey(): Promise<Uint8Array> {
  if (!keyPromise) {
    keyPromise = loadKey().catch((error) => {
      keyPromise = null;
      throw error;
    });
  }
  return keyPromise;
}

export async function encryptString(plaintext: string): Promise<string> {
  const key = await getKey();
  const iv = getRandomBytes(IV_BYTES);
  const sealed = gcm(key, iv).encrypt(utf8ToBytes(plaintext));
  return PREFIX + toBase64(concatBytes(iv, sealed));
}

export async function decryptString(stored: string): Promise<string> {
  // Legacy plaintext snapshots are returned as-is and re-encrypted on the next
  // write, giving a transparent, lossless migration.
  if (!stored.startsWith(PREFIX)) return stored;
  const packed = fromBase64(stored.slice(PREFIX.length));
  const iv = packed.subarray(0, IV_BYTES);
  const sealed = packed.subarray(IV_BYTES);
  const key = await getKey();
  return bytesToUtf8(gcm(key, iv).decrypt(sealed));
}

// Raw-byte AES-GCM helpers (IV prepended) reused for encrypting receipt files
// at rest with the same per-install device key.
export async function encryptBytes(data: Uint8Array): Promise<Uint8Array> {
  const key = await getKey();
  const iv = getRandomBytes(IV_BYTES);
  return concatBytes(iv, gcm(key, iv).encrypt(data));
}

export async function decryptBytes(data: Uint8Array): Promise<Uint8Array> {
  const key = await getKey();
  const iv = data.subarray(0, IV_BYTES);
  return gcm(key, iv).decrypt(data.subarray(IV_BYTES));
}

export async function readSecureJSON<T>(key: string): Promise<T | null> {
  const raw = await AsyncStorage.getItem(key);
  if (raw === null) return null;
  return JSON.parse(await decryptString(raw)) as T;
}

export async function writeSecureJSON(key: string, value: unknown): Promise<void> {
  await AsyncStorage.setItem(key, await encryptString(JSON.stringify(value)));
}
