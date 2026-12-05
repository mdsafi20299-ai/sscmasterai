import { decodePng, imageHash, signReceipt, verifyReceipt } from './receipt.ts';
const receipt = { id: '67c5e221-b130-45fe-9e2a-984a3694c99d', owner: 'owner-a', prompt: 'বাংলা ছবি', hash: 'a'.repeat(64), expires: Date.now() + 100000 };
Deno.test('generated receipt permits its owner', async () => {
 const token = await signReceipt(receipt, 'test-private-secret');
 if ((await verifyReceipt(token, 'test-private-secret', 'owner-a'))?.prompt !== 'বাংলা ছবি') throw new Error('Owner receipt rejected');
});
Deno.test('generated receipt rejects another account', async () => {
 const token = await signReceipt(receipt, 'test-private-secret');
 if (await verifyReceipt(token, 'test-private-secret', 'owner-b')) throw new Error('Cross-owner receipt accepted');
});
Deno.test('expired save receipts cannot persist private images', async () => {
 const token = await signReceipt({ ...receipt, expires: Date.now() - 1 }, 'test-private-secret');
 if (await verifyReceipt(token, 'test-private-secret', 'owner-a')) throw new Error('Expired receipt accepted');
});
Deno.test('modified receipts are rejected', async () => {
 const token = await signReceipt(receipt, 'test-private-secret');
 if (await verifyReceipt(token.replace(/.$/, 'x'), 'test-private-secret', 'owner-a')) throw new Error('Modified receipt accepted');
});
Deno.test('only PNG file bytes are accepted', () => {
 let rejected = false;
 try { decodePng('data:image/png;base64,' + btoa('not an image')); } catch { rejected = true; }
 if (!rejected) throw new Error('Invalid file accepted');
});
Deno.test('hash binds receipts to exact file bytes', async () => {
 if (await imageHash(new Uint8Array([1])) === await imageHash(new Uint8Array([2]))) throw new Error('Different images have the same hash');
});
