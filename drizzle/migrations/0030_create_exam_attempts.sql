CREATE TABLE public.exam_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  client_attempt_id text NOT NULL,
  subject text NOT NULL,
  chapter text,
  question_type text NOT NULL DEFAULT 'mcq',
  total integer NOT NULL DEFAULT 0,
  correct integer NOT NULL DEFAULT 0,
  wrong integer NOT NULL DEFAULT 0,
  skipped integer NOT NULL DEFAULT 0,
  percent integer NOT NULL DEFAULT 0,
  duration_sec integer NOT NULL DEFAULT 0,
  questions jsonb NOT NULL DEFAULT '[]'::jsonb,
  taken_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT exam_attempts_counts CHECK (total >= 0 AND correct >= 0 AND wrong >= 0 AND skipped >= 0 AND percent BETWEEN 0 AND 100 AND duration_sec >= 0),
  CONSTRAINT exam_attempts_questions_array CHECK (jsonb_typeof(questions) = 'array' AND jsonb_array_length(questions) <= 200),
  CONSTRAINT exam_attempts_unique_client UNIQUE (user_id, client_attempt_id)
);
COMMENT ON TABLE public.exam_attempts IS 'Owner-scoped practice exam attempts; never used for certificates.';
CREATE INDEX exam_attempts_user_taken_idx ON public.exam_attempts (user_id, taken_at DESC);
GRANT SELECT, INSERT, DELETE ON public.exam_attempts TO authenticated;
GRANT ALL ON public.exam_attempts TO service_role;
ALTER TABLE public.exam_attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students read own exam attempts" ON public.exam_attempts FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Students save own exam attempts" ON public.exam_attempts FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Students delete own exam attempts" ON public.exam_attempts FOR DELETE TO authenticated USING (user_id = (select auth.uid()));