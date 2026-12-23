import { decryptSessionValue, encryptSessionValue, generateSessionKey } from '@/lib/session-crypto';

describe('session crypto helpers', () => {
  const keyHex = '00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff';
  const ivHex = '0102030405060708090a0b0c0d0e0f10';

  it('encrypts and decrypts session payloads', () => {
    const payload = JSON.stringify({ access_token: 'secret-token', refresh_token: 'refresh' });
    const encrypted = encryptSessionValue(payload, keyHex, ivHex);

    expect(encrypted).not.toContain('secret-token');
    expect(encrypted.startsWith('v1.')).toBe(true);
    expect(decryptSessionValue(encrypted, keyHex)).toBe(payload);
  });

  it('uses a random IV for each encryption', () => {
    const first = encryptSessionValue('same', keyHex);
    const second = encryptSessionValue('same', keyHex);
    expect(first).not.toBe(second);
    expect(decryptSessionValue(first, keyHex)).toBe('same');
    expect(decryptSessionValue(second, keyHex)).toBe('same');
  });

  it('rejects malformed payloads', () => {
    expect(() => decryptSessionValue('not-encrypted', keyHex)).toThrow();
    expect(() => decryptSessionValue('v1.aa', keyHex)).toThrow();
  });

  it('generates a 256-bit session key as hex', () => {
    expect(generateSessionKey()).toMatch(/^[0-9a-f]{64}$/);
  });
});
