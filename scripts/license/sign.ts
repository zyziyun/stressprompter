// Issues one Pro license code: npm run license:sign -- "note about buyer"
// The note is only printed for your records; it is not put in the code.
import { createPrivateKey, sign, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const KEY_PATH = join(homedir(), '.config', 'stressprompter', 'license_ed25519.pem');
const key = createPrivateKey(readFileSync(KEY_PATH));
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const id = Array.from(randomBytes(10), (b: number) => alphabet[b % alphabet.length]).join('');
const sig = sign(null, Buffer.from(`SP1:${id}`), key).toString('base64url');
console.log(`${new Date().toISOString()}  ${process.argv.slice(2).join(' ')}`);
console.log(`SP1-${id}-${sig}`);
