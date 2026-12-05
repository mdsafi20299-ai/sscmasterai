import { supabase } from '@/integrations/supabase/client';
export const IMAGE_BUCKET = 'ai-generated-images';
export type GeneratedImageResult = { image: string; id: string; saved: boolean; receipt: string };
export type StoredImage = { id: string; user_id: string; prompt: string; storage_path: string; created_at: string };
export const shouldPersistGeneratedImage = (privacyMode: string) => privacyMode === 'normal';

export async function createAiImage(prompt: string, privacyMode = 'normal', requestId = crypto.randomUUID()): Promise<GeneratedImageResult> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('ছবি বানাতে লগইন করো।');
  const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-image`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
    body: JSON.stringify({ prompt, request_id: requestId, persist: shouldPersistGeneratedImage(privacyMode) }),
  });
  const result = await response.json();
  if (!response.ok || !result.image) throw new Error(result.error || 'ছবি তৈরি হয়নি।');
  return result;
}

export async function saveGeneratedImage(result: GeneratedImageResult): Promise<void> {
  const { data, error } = await supabase.functions.invoke('generate-image', { body: { action: 'save', image: result.image, receipt: result.receipt } });
  if (error || !data?.saved) throw new Error(data?.error || 'সংগ্রহে জমা হয়নি; আবার চেষ্টা করো।');
}

export async function signedImageUrl(path: string) {
  const { data, error } = await supabase.storage.from(IMAGE_BUCKET).createSignedUrl(path, 300);
  if (error || !data) throw new Error('ছবিটি খোলা যায়নি; আবার চেষ্টা করো।');
  return data.signedUrl;
}