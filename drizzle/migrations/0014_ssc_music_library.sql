CREATE TABLE public.music_singers (
  id text PRIMARY KEY,
  name text NOT NULL,
  channel_url text NOT NULL,
  region text NOT NULL DEFAULT 'international',
  is_featured boolean NOT NULL DEFAULT false
);
GRANT SELECT ON public.music_singers TO authenticated;
GRANT ALL ON public.music_singers TO service_role;
ALTER TABLE public.music_singers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users browse singers" ON public.music_singers FOR SELECT TO authenticated USING (true);

CREATE TABLE public.music_albums (
  id text PRIMARY KEY,
  singer_id text NOT NULL REFERENCES public.music_singers(id) ON DELETE RESTRICT,
  name text NOT NULL,
  cover_url text,
  source_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.music_albums TO authenticated;
GRANT ALL ON public.music_albums TO service_role;
ALTER TABLE public.music_albums ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users browse album listings" ON public.music_albums FOR SELECT TO authenticated USING (true);

CREATE TABLE public.music_songs (
  id text PRIMARY KEY,
  singer_id text NOT NULL REFERENCES public.music_singers(id) ON DELETE RESTRICT,
  title text NOT NULL,
  video_id text NOT NULL UNIQUE,
  source_url text NOT NULL UNIQUE,
  language text NOT NULL DEFAULT 'bn',
  category text NOT NULL DEFAULT 'famous',
  is_featured boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  duration_seconds integer,
  album_id text REFERENCES public.music_albums(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.music_songs TO authenticated;
GRANT ALL ON public.music_songs TO service_role;
ALTER TABLE public.music_songs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users browse active songs" ON public.music_songs FOR SELECT TO authenticated USING (is_active = true);

CREATE TABLE public.music_playlists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.music_playlists TO authenticated;
GRANT ALL ON public.music_playlists TO service_role;
ALTER TABLE public.music_playlists ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their own playlists" ON public.music_playlists FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.music_playlist_songs (
  playlist_id uuid NOT NULL REFERENCES public.music_playlists(id) ON DELETE CASCADE,
  song_id text NOT NULL REFERENCES public.music_songs(id) ON DELETE CASCADE,
  position integer NOT NULL DEFAULT 0,
  PRIMARY KEY (playlist_id, song_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.music_playlist_songs TO authenticated;
GRANT ALL ON public.music_playlist_songs TO service_role;
ALTER TABLE public.music_playlist_songs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage tracks in their own playlists" ON public.music_playlist_songs FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.music_playlists p WHERE p.id = playlist_id AND p.user_id = auth.uid())
) WITH CHECK (
  EXISTS (SELECT 1 FROM public.music_playlists p WHERE p.id = playlist_id AND p.user_id = auth.uid())
);

CREATE TABLE public.music_favorites (
  user_id uuid NOT NULL,
  song_id text NOT NULL REFERENCES public.music_songs(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, song_id)
);
GRANT SELECT, INSERT, DELETE ON public.music_favorites TO authenticated;
GRANT ALL ON public.music_favorites TO service_role;
ALTER TABLE public.music_favorites ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their own music favorites" ON public.music_favorites FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.music_listening_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  song_id text NOT NULL REFERENCES public.music_songs(id) ON DELETE CASCADE,
  played_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.music_listening_history TO authenticated;
GRANT ALL ON public.music_listening_history TO service_role;
ALTER TABLE public.music_listening_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their own listening history" ON public.music_listening_history FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE INDEX music_history_user_idx ON public.music_listening_history (user_id, played_at DESC);

INSERT INTO public.music_singers (id, name, channel_url, region, is_featured) VALUES
  ('tanveer-evan', 'Tanveer Evan', 'https://www.youtube.com/@TanveerEvan', 'bangladesh', true),
  ('arijit-singh', 'Arijit Singh', 'https://www.youtube.com/@Official_ArijitSingh', 'india', true);

INSERT INTO public.music_songs (id, singer_id, title, video_id, source_url, language, category, is_featured, is_active) VALUES
  ('maine-royaan', 'tanveer-evan', 'Maine Royaan', 'o7In7se2Kl4', 'https://www.youtube.com/watch?v=o7In7se2Kl4', 'hi', 'famous', true, true),
  ('akash', 'tanveer-evan', 'Akash (আকাশ)', 'VNA-Ujp-opI', 'https://www.youtube.com/watch?v=VNA-Ujp-opI', 'bn', 'famous', true, true),
  ('kotha-diye-jao', 'tanveer-evan', 'Kotha Diye Jao', '80ZtKQU5l44', 'https://www.youtube.com/watch?v=80ZtKQU5l44', 'bn', 'famous', true, true),
  ('chuye-dekho-amay', 'tanveer-evan', 'Chuye Dekho Amay (ছুঁয়ে দেখো আমায়)', 'e2mUj9rGSmQ', 'https://www.youtube.com/watch?v=e2mUj9rGSmQ', 'bn', 'famous', true, true),
  ('jaane-kyun', 'tanveer-evan', 'Jaane Kyun', 'kK38gWsXQ_0', 'https://www.youtube.com/watch?v=kK38gWsXQ_0', 'hi', 'famous', false, true),
  ('kesariya', 'arijit-singh', 'Kesariya', 'BddP6PYo2gs', 'https://www.youtube.com/watch?v=BddP6PYo2gs', 'hi', 'famous', true, true);