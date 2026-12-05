import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { generateImage, GatewayError } from 'npm:@lovable.dev/ai-gateway@0.1.21';
import type {} from '../_shared/ai-gateway/models.d.ts';
import { z } from 'npm:zod@3.25.76';
import { decodePng, imageHash, signReceipt, verifyReceipt, type ImageReceipt } from './receipt.ts';

const Body = z.discriminatedUnion('action', [
  z.object({ action: z.literal('generate'), prompt: z.string().trim().min(1).max(2000), request_id: z.string().uuid().optional(), persist: z.boolean().default(true) }),
  z.object({ action: z.literal('save'), image: z.string().max(29_360_128), receipt: z.string().max(20_000) }),
]);
const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  const url = Deno.env.get('SUPABASE_URL');
  const anon = Deno.env.get('SUPABASE_ANON_KEY');
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !anon || !service) return json({ error: 'ছবি সংরক্ষণের সেবা প্রস্তুত নয়।' }, 503);
  const authorization = req.headers.get('Authorization') ?? '';
  const ownerClient = createClient(url, anon, { global: { headers: { Authorization: authorization } } });
  const { data: { user }, error: authError } = await ownerClient.auth.getUser(authorization.replace(/^Bearer\s+/i, ''));
  if (authError || !user) return json({ error: 'ছবি তৈরি বা সংরক্ষণ করতে লগইন করো।' }, 401);
  const admin = createClient(url, service);
  let activeId: string | null = null;
  try {
    const raw = await req.json();
    const parsed = Body.safeParse({ ...raw, action: raw.action ?? 'generate' });
    if (!parsed.success) return json({ error: 'ছবির বিবরণ বা সংরক্ষণের তথ্য সঠিক নয়।' }, 400);
    const body = parsed.data;
    const save = async (receipt: ImageReceipt, bytes: Uint8Array) => {
      const path = `${user.id}/${receipt.id}.png`;
      const { error: uploadError } = await admin.storage.from('ai-generated-images').upload(path, bytes, { contentType: 'image/png', upsert: true });
      if (uploadError) return false;
      const { error: rowError } = await admin.from('ai_generated_images').upsert({ id: receipt.id, user_id: user.id, prompt: receipt.prompt, storage_path: path }, { onConflict: 'id', ignoreDuplicates: true });
      if (rowError) return false;
      await admin.from('ai_image_requests').update({ status: 'saved' }).eq('id', receipt.id).eq('user_id', user.id);
      return true;
    };
    if (body.action === 'save') {
      const receipt = await verifyReceipt(body.receipt, service, user.id);
      if (!receipt) return json({ error: 'সংরক্ষণের অনুমতি শেষ হয়েছে বা এই ছবিটি তোমার নয়।' }, 403);
      const bytes = decodePng(body.image);
      if (await imageHash(bytes) !== receipt.hash) return json({ error: 'ছবিটি পরিবর্তিত হয়েছে; সংরক্ষণ করা হয়নি।' }, 400);
      const { error } = await admin.from('ai_image_requests').upsert({ id: receipt.id, user_id: user.id, prompt: receipt.prompt, status: 'generated', image_hash: receipt.hash }, { onConflict: 'id', ignoreDuplicates: true });
      if (error) return json({ error: 'সংগ্রহ প্রস্তুত হয়নি; আবার চেষ্টা করো।' }, 503);
      return json({ id: receipt.id, saved: await save(receipt, bytes) });
    }
    const id = body.request_id ?? crypto.randomUUID();
    if (body.persist) {
      const { error: claimError } = await admin.from('ai_image_requests').insert({ id, user_id: user.id, prompt: body.prompt });
      if (claimError) {
        if (claimError.code !== '23505') return json({ error: 'ছবি তৈরির অনুরোধ সংরক্ষণ হয়নি।' }, 503);
        const { data: existing } = await admin.from('ai_generated_images').select('id,storage_path').eq('id', id).eq('user_id', user.id).maybeSingle();
        if (existing) {
          const { data: file } = await admin.storage.from('ai-generated-images').download(existing.storage_path);
          if (file) {
            const bytes = new Uint8Array(await file.arrayBuffer());
            let binary = ''; for (const byte of bytes) binary += String.fromCharCode(byte);
            return json({ id, image: `data:image/png;base64,${btoa(binary)}`, saved: true, receipt: '' });
          }
        }
        return json({ error: 'এই অনুরোধ আগে পাঠানো হয়েছে; নতুন করে AI চালানো হয়নি। Image Store দেখো।' }, 409);
      }
      activeId = id;
    }
    const result = await generateImage({ model: 'google/gemini-3.1-flash-image', prompt: body.prompt });
    const base64 = result.data?.[0]?.b64_json;
    if (!base64) throw new Error('No image returned');
    const image = `data:image/png;base64,${base64}`;
    const bytes = decodePng(image);
    const receipt: ImageReceipt = { id, owner: user.id, prompt: body.prompt, hash: await imageHash(bytes), expires: Date.now() + 24 * 60 * 60 * 1000 };
    const token = await signReceipt(receipt, service);
    let saved = false;
    if (body.persist) {
      const { error } = await admin.from('ai_image_requests').update({ status: 'generated', image_hash: receipt.hash }).eq('id', id).eq('user_id', user.id);
      if (!error) saved = await save(receipt, bytes);
    }
    return json({ id, image, receipt: token, saved });
  } catch (error) {
    const ambiguous = error instanceof GatewayError && error.outcome === 'unknown';
    if (activeId) await admin.from('ai_image_requests').update({ status: ambiguous ? 'unknown' : 'failed' }).eq('id', activeId).eq('user_id', user.id);
    if (error instanceof GatewayError) {
      console.error('image generation failure', { code: error.code, status: error.httpStatus, outcome: error.outcome, ids: error.ids });
      const status = error.httpStatus === 402 || error.httpStatus === 429 ? error.httpStatus : 502;
      return json({ error: status === 402 ? 'ছবি তৈরির AI ক্রেডিট শেষ হয়েছে।' : status === 429 ? 'এখন অনেক অনুরোধ; একটু পরে চেষ্টা করো।' : 'ছবি তৈরির ফলাফল নিশ্চিত হয়নি; আবার পাঠানোর আগে Image Store দেখো।' }, status);
    }
    return json({ error: 'ছবি তৈরি বা সংরক্ষণ হয়নি; তথ্য ও সংযোগ পরীক্ষা করো।' }, 500);
  }
});
