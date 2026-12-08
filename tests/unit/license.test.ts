import { describe, it, expect } from 'vitest';
import { generateKeyPairSync, sign } from 'node:crypto';
import { verifyCode, parseCode } from '../../src/core/lib/license.ts';

const { publicKey, privateKey } = generateKeyPairSync('ed25519');
const pub = publicKey.export({ format: 'jwk' }).x as string;
const make = (id: string) => `SP1-${id}-${sign(null, Buffer.from(`SP1:${id}`), privateKey).toString('base64url')}`;

describe('license codes', () => {
  it('accepts a code signed by the matching key', async () => {
    expect(await verifyCode(make('ABCDEFGH23'), pub)).toBe(true);
  });
  it('rejects a code with a changed id', async () => {
    const code = make('ABCDEFGH23').replace('ABCDEFGH23', 'ABCDEFGH24');
    expect(await verifyCode(code, pub)).toBe(false);
  });
  it('rejects a code signed by another key', async () => {
    const other = generateKeyPairSync('ed25519');
    const code = `SP1-ABCDEFGH23-${sign(null, Buffer.from('SP1:ABCDEFGH23'), other.privateKey).toString('base64url')}`;
    expect(await verifyCode(code, pub)).toBe(false);
  });
  it('rejects malformed input', async () => {
    expect(parseCode('hello')).toBeNull();
    expect(await verifyCode('SP1-short-sig', pub)).toBe(false);
  });
});
