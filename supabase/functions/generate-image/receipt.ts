const encoder = new TextEncoder();
export const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
export type ImageReceipt = { id: string; owner: string; prompt: string; hash: string; expires: number };

export function decodePng(image: string): Uint8Array {
  if (!image.startsWith('data:image/png;base64,') || image.length > MAX_IMAGE_BYTES * 1.4) throw new Error('Invalid image');
  const bytes = Uint8Array.from(atob(image.slice(22)), (c) => c.charCodeAt(0));
  if (bytes.length > MAX_IMAGE_BYTES || bytes.length < 8 || ![137,80,78,71,13,10,26,10].every((value, i) => bytes[i] === value)) throw new Error('Invalid PNG');
  return bytes;
}
export async function imageHash(bytes: Uint8Array) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array(bytes).buffer))).map((b) => b.toString(16).padStart(2,'0')).join('');
}
async function key(secret: string) {
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign','verify']);
}
export async function signReceipt(receipt: ImageReceipt, secret: string) {
  const payload = JSON.stringify(receipt);
  const signature = await crypto.subtle.sign('HMAC', await key(secret), encoder.encode(payload));
  return `${btoa(String.fromCharCode(...encoder.encode(payload)))}.${btoa(String.fromCharCode(...new Uint8Array(signature)))}`;
}
export async function verifyReceipt(token: string, secret: string, owner: string): Promise<ImageReceipt | null> {
  try {
    const [payload, signature] = token.split('.');
    if (!payload || !signature) return null;
    const bytes = Uint8Array.from(atob(payload), (c) => c.charCodeAt(0));
    const valid = await crypto.subtle.verify('HMAC', await key(secret), Uint8Array.from(atob(signature), (c) => c.charCodeAt(0)), bytes);
    if (!valid) return null;
    const value = JSON.parse(new TextDecoder().decode(bytes));
    if (value.owner !== owner || value.expires < Date.now() || typeof value.prompt !== 'string' || !/^[a-f0-9]{64}$/.test(value.hash)) return null;
    return value;
  } catch { return null; }
}