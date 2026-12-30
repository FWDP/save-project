import { ImageManipulator, SaveFormat, type ImageRef, type ImageResult } from 'expo-image-manipulator';
import { File, Paths, Directory } from 'expo-file-system';
import { randomUUID } from 'expo-crypto';
import { Platform } from 'react-native';
import { concatBytes } from '@noble/ciphers/utils';
import { encryptBytes, decryptBytes, toBase64 } from './secure-json';

// Native receipt photos are encrypted at rest (AES-256-GCM via the device key).
// File layout: MAGIC(8) || IV(12) || ciphertext+tag. Legacy plaintext JPEGs are
// detected by the absence of MAGIC and read as-is (lossless migration). Web
// receipts live as data URIs inside the already-encrypted finance snapshot.
const RECEIPT_MAGIC = 'SAVEENC1';
const MAGIC = Uint8Array.from([...RECEIPT_MAGIC].map((c) => c.charCodeAt(0)));

function hasMagic(bytes: Uint8Array): boolean {
  if (bytes.length < MAGIC.length) return false;
  for (let i = 0; i < MAGIC.length; i++) if (bytes[i] !== MAGIC[i]) return false;
  return true;
}

export async function persistReceipt(uri: string, mimeType?: string) {
  if (Platform.OS === 'web') {
    if (uri.startsWith('data:image/')) return uri;
    if (!uri.startsWith('blob:')) throw new Error('Choose a local receipt photo.');
    const response = await fetch(uri);
    if (!response.ok) throw new Error('Could not read receipt photo.');
    const blob = await response.blob();
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Could not store receipt photo.'));
      reader.readAsDataURL(blob);
    });
  }
  if (!/^(file:|content:)/.test(uri)) throw new Error('Choose a local receipt photo.');
  const folder = new Directory(Paths.document, 'receipts');
  folder.create({ idempotent: true, intermediates: true });
  // Bound decoded image memory while retaining enough detail for small receipt text.
  const context = ImageManipulator.manipulate(uri);
  let image: ImageRef | undefined;
  let output: ImageResult;
  try {
    image = await context.renderAsync();
    if (image.width > 2560 || image.height > 2560) {
      context.resize(image.width >= image.height ? { width: 2560 } : { height: 2560 });
      image.release();
      image = undefined;
      image = await context.renderAsync();
    }
    output = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.85 });
  } finally { image?.release(); context.release(); }
  const temporary = new File(output.uri);
  try {
    const jpeg = await temporary.bytes();
    const file = new File(folder, `${randomUUID()}.enc`);
    file.write(concatBytes(MAGIC, await encryptBytes(jpeg)));
    return file.uri;
  } finally { temporary.delete(); }
}

// Decrypted receipt bytes (native encrypted file, legacy plaintext, or web data
// URI). Used for AI scanning and ZIP export so plaintext never persists.
export async function readReceiptBytes(uri: string): Promise<Uint8Array> {
  if (!/^(file:|content:|blob:|data:image\/)/.test(uri)) throw new Error('Receipt is not local.');
  if (Platform.OS === 'web') {
    const response = await fetch(uri);
    if (!response.ok) throw new Error('Could not read receipt photo.');
    return new Uint8Array(await response.arrayBuffer());
  }
  const bytes = await new File(uri).bytes();
  return hasMagic(bytes) ? decryptBytes(bytes.subarray(MAGIC.length)) : bytes;
}

export async function readReceiptAsBase64(uri: string): Promise<string> {
  if (!/^(file:|content:|blob:|data:image\/)/.test(uri)) throw new Error('Receipt is not local.');
  if (Platform.OS === 'web') {
    const res = await fetch(uri);
    const blob = await res.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = (reader.result as string) || '';
        resolve(result.includes(',') ? result.split(',')[1] : result);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }
  return toBase64(await readReceiptBytes(uri));
}

// A displayable URI for <Image>: web/data/blob URIs pass through; native files
// are decrypted to a data URI so plaintext is never written back to disk.
export async function receiptDisplayUri(uri: string): Promise<string> {
  if (Platform.OS === 'web' || uri.startsWith('data:') || uri.startsWith('blob:')) return uri;
  return `data:image/jpeg;base64,${toBase64(await readReceiptBytes(uri))}`;
}

// Transient plaintext copy in cache for the AI upload (RN FormData needs a real
// File). The caller MUST delete the returned file after the request completes.
export async function decryptReceiptToTempFile(uri: string): Promise<string> {
  const bytes = await readReceiptBytes(uri);
  const temp = new File(Paths.cache, `receipt-scan-${randomUUID()}.jpg`);
  temp.write(bytes);
  return temp.uri;
}
