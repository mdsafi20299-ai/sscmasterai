import { supabase } from "@/integrations/supabase/client";
export async function requestSocialMediaObjectUrl(path: string | null): Promise<string | null> {
  if (!path) return null;
  const { data, error, response } = await supabase.functions.invoke("social-media", { body: { path } });
  if (error || !(data instanceof Blob)) return null;
  const contentType = response?.headers.get("X-Media-Type") ?? data.type;
  const media = data.type === contentType ? data : new Blob([data], { type: contentType });
  return URL.createObjectURL(media);
}
