import { supabase } from "@/integrations/supabase/client";

const functionUrl = (name: string) => {
  const baseUrl = import.meta.env.VITE_SUPABASE_URL;
  if (!baseUrl) throw new Error("supabase_url_missing");
  if (!/^[a-z][a-z0-9-]*$/u.test(name)) throw new Error("invalid_function_name");
  return `${baseUrl}/functions/v1/${name}`;
};

/** Calls an Edge Function with the current user's access token. */
export async function callAuthenticatedFunction(
  name: string,
  init: RequestInit = {},
): Promise<Response> {
  const { data, error } = await supabase.auth.getSession();
  const accessToken = data.session?.access_token;
  if (error || !accessToken) throw new Error("login_required");

  const apiKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!apiKey) throw new Error("supabase_publishable_key_missing");

  const headers = new Headers(init.headers);
  headers.set("apikey", apiKey);
  headers.set("Authorization", `Bearer ${accessToken}`);

  return fetch(functionUrl(name), { ...init, headers });
}

export async function readFunctionJson(response: Response): Promise<Record<string, unknown>> {
  let value: unknown;
  try {
    value = await response.json();
  } catch {
    throw new Error(`invalid_function_response_${response.status}`);
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`invalid_function_response_${response.status}`);
  }
  return value as Record<string, unknown>;
}
