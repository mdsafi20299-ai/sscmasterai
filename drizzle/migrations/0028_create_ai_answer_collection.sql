CREATE TABLE public.ai_answer_collection_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('liked','saved','downloaded')),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  content text NOT NULL CHECK (char_length(content) BETWEEN 1 AND 100000),
  content_key text NOT NULL CHECK (char_length(content_key) BETWEEN 1 AND 128),
  source text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, kind, content_key)
);
CREATE INDEX ai_answer_collection_items_user_kind_created_idx ON public.ai_answer_collection_items (user_id, kind, created_at DESC);
ALTER TABLE public.ai_answer_collection_items ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, DELETE ON public.ai_answer_collection_items TO authenticated;
CREATE POLICY "Owners read their collection" ON public.ai_answer_collection_items FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Owners add to their collection" ON public.ai_answer_collection_items FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Owners remove from their collection" ON public.ai_answer_collection_items FOR DELETE TO authenticated USING (user_id = (select auth.uid()));