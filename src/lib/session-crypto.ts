import aesjs from 'aes-js';

const KEY_BYTES = 32;
const IV_BYTES = 16;
const VERSION_PREFIX = 'v1';

function bytesToHex(bytes: Uint8Array): string {
  let result = '';
  for (let index = 0; index < bytes.length; index += 1) {
    result += bytes[index].toString(16).padStart(2, '0');
  }
  return result;
}

function hexToBytes(hex: string): Uint8Array {
  if (hex.length % 2 !== 0 || /[^0-9a-f]/i.test(hex)) {
    throw new Error('Invalid hex value');
  }
  const bytes = new Uint8Array(hex.length / 2);
  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = parseInt(hex.slice(index * 2, index * 2 + 2), 16);
  }
  return bytes;
}

export function getRandomBytes(length: number): Uint8Array {
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi || typeof cryptoApi.getRandomValues !== 'function') {
    throw new Error('Secure random number generator is not available');
  }
  const bytes = new Uint8Array(length);
  cryptoApi.getRandomValues(bytes);
  return bytes;
}

export function generateSessionKey(): string {
  return bytesToHex(getRandomBytes(KEY_BYTES));
}

export function encryptSessionValue(
  plaintext: string,
  keyHex: string,
  ivHex: string = bytesToHex(getRandomBytes(IV_BYTES)),
): string {
  const key = hexToBytes(keyHex);
  const iv = hexToBytes(ivHex);
  if (key.length !== KEY_BYTES || iv.length !== IV_BYTES) {
    throw new Error('Invalid encryption key or IV length');
  }

  const cipher = new aesjs.ModeOfOperation.ctr(key, iv);
  const encrypted = cipher.encrypt(aesjs.utils.utf8.toBytes(plaintext));
  return `${VERSION_PREFIX}.${ivHex}.${bytesToHex(encrypted)}`;
}

export function decryptSessionValue(payload: string, keyHex: string): string {
  const [version, ivHex, cipherHex] = payload.split('.');
  if (version !== VERSION_PREFIX || !ivHex || !cipherHex) {
    throw new Error('Invalid encrypted session payload');
  }

  const key = hexToBytes(keyHex);
  const iv = hexToBytes(ivHex);
  if (key.length !== KEY_BYTES || iv.length !== IV_BYTES) {
    throw new Error('Invalid encryption key or IV length');
  }

  const cipher = new aesjs.ModeOfOperation.ctr(key, iv);
  const decrypted = cipher.decrypt(hexToBytes(cipherHex));
  return aesjs.utils.utf8.fromBytes(decrypted);
}
