CREATE TABLE public.word_lookup_cache (
  word text PRIMARY KEY CHECK (char_length(word) BETWEEN 1 AND 80),
  result jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.word_lookup_cache TO service_role;
ALTER TABLE public.word_lookup_cache ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.saved_words (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  word text NOT NULL CHECK (char_length(word) BETWEEN 1 AND 80),
  meaning text NOT NULL DEFAULT '' CHECK (char_length(meaning) <= 500),
  pinned boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, word)
);
CREATE INDEX saved_words_user_created_idx ON public.saved_words (user_id, pinned DESC, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.saved_words TO authenticated;
GRANT ALL ON public.saved_words TO service_role;
ALTER TABLE public.saved_words ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students read their saved words" ON public.saved_words FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Students save their own words" ON public.saved_words FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Students update their saved words" ON public.saved_words FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Students delete their saved words" ON public.saved_words FOR DELETE TO authenticated USING (auth.uid() = user_id);