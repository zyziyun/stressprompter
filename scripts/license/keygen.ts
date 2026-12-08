// Creates the Ed25519 key pair for Pro license codes.
// The private key is written OUTSIDE the repo and never ships.
import { generateKeyPairSync } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export const KEY_DIR = join(homedir(), '.config', 'stressprompter');
export const KEY_PATH = join(KEY_DIR, 'license_ed25519.pem');

if (existsSync(KEY_PATH)) {
  console.error(`A key already exists at ${KEY_PATH}. Delete it yourself if you really want a new one; old codes will stop working.`);
  process.exit(1);
}
const { publicKey, privateKey } = generateKeyPairSync('ed25519');
mkdirSync(KEY_DIR, { recursive: true, mode: 0o700 });
writeFileSync(KEY_PATH, privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600 });
const raw = publicKey.export({ format: 'jwk' }).x as string; // base64url of the raw 32 bytes
console.log(`Private key: ${KEY_PATH} (back it up, keep it secret)`);
console.log(`Public key for src/config.ts licensePublicKey:\n${raw}`);
