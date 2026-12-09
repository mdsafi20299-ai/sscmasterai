CREATE TABLE public.question_generation_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  generation_id uuid NOT NULL,
  question_text text NOT NULL CHECK (char_length(question_text) BETWEEN 1 AND 4000),
  subject text NOT NULL CHECK (char_length(subject) BETWEEN 1 AND 120),
  chapter text CHECK (chapter IS NULL OR char_length(chapter) <= 200),
  topic text CHECK (topic IS NULL OR char_length(topic) <= 200),
  difficulty text NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
  question_type text NOT NULL CHECK (question_type IN ('mcq', 'cq', 'sq')),
  fingerprint text NOT NULL CHECK (char_length(fingerprint) BETWEEN 16 AND 128),
  source_method text NOT NULL DEFAULT 'ai_practice' CHECK (source_method IN ('ai_practice', 'verified_question_bank')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, fingerprint)
);
GRANT SELECT, INSERT ON public.question_generation_history TO authenticated;
GRANT ALL ON public.question_generation_history TO service_role;
ALTER TABLE public.question_generation_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Learners read own generated question history" ON public.question_generation_history
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Learners save own generated question history" ON public.question_generation_history
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE INDEX question_generation_history_user_subject_idx
  ON public.question_generation_history (user_id, subject, created_at DESC);