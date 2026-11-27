ALTER TABLE public.skill_progress
  ADD COLUMN last_lesson_id text,
  ADD COLUMN learning_history jsonb NOT NULL DEFAULT '[]'::jsonb;