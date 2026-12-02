CREATE TABLE public.reels_profiles (
  user_id uuid PRIMARY KEY,
  handle text NOT NULL UNIQUE,
  full_name text NOT NULL,
  ssc_batch text NOT NULL DEFAULT '',
  bio text NOT NULL DEFAULT '',
  avatar_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reels_profiles TO authenticated;
GRANT ALL ON public.reels_profiles TO service_role;
ALTER TABLE public.reels_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view Reels profile cards" ON public.reels_profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users create their own Reels profile" ON public.reels_profiles FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users edit their own Reels profile" ON public.reels_profiles FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users remove their own Reels profile" ON public.reels_profiles FOR DELETE TO authenticated USING (user_id = auth.uid());