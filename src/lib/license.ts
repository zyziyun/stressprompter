// Offline check of Pro license codes: SP1-<id>-<ed25519 signature>.
// Only the public key is in the app; codes are signed on the owner's machine.

const b64urlToBytes = (s: string): Uint8Array<ArrayBuffer> => {
  const pad = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4);
  const bin = atob(pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};

export function parseCode(code: string): { id: string; sig: string } | null {
  const m = /^SP1-([A-Z2-9]{10})-([A-Za-z0-9_-]{86})$/.exec(code.trim());
  return m ? { id: m[1], sig: m[2] } : null;
}

export async function verifyCode(code: string, publicKeyB64url: string): Promise<boolean> {
  const parsed = parseCode(code);
  if (!parsed) return false;
  try {
    const key = await crypto.subtle.importKey('raw', b64urlToBytes(publicKeyB64url), { name: 'Ed25519' }, false, ['verify']);
    return await crypto.subtle.verify('Ed25519', key, b64urlToBytes(parsed.sig), new TextEncoder().encode(`SP1:${parsed.id}`));
  } catch {
    return false;
  }
}
