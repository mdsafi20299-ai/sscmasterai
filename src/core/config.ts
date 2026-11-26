/** Client-safe configuration. Only publishable values ever live here. */
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const config = {
  supabaseUrl: SUPABASE_URL,
  /** Publishable (anon) key — safe in the browser, protected by RLS. */
  publishableKey: PUBLISHABLE_KEY,
  fn: (name: string) => `${SUPABASE_URL}/functions/v1/${name}`,
  /** Auth header for public edge-function calls. */
  fnHeaders: (): Record<string, string> => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${PUBLISHABLE_KEY}`,
  }),
  appVersion: "2.0.0",
};
