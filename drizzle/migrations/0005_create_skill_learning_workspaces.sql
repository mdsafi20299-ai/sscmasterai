CREATE TABLE public.skill_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  skill_id text NOT NULL,
  completed_lesson_ids text[] NOT NULL DEFAULT ARRAY[]::text[],
  saved_lesson_ids text[] NOT NULL DEFAULT ARRAY[]::text[],
  quiz_scores jsonb NOT NULL DEFAULT '{}'::jsonb,
  last_opened_screen text NOT NULL DEFAULT 'learn',
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT skill_progress_user_skill_unique UNIQUE (user_id, skill_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.skill_progress TO authenticated;
GRANT ALL ON public.skill_progress TO service_role;
ALTER TABLE public.skill_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students manage own skill progress" ON public.skill_progress
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE TABLE public.skill_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  skill_id text NOT NULL,
  workspace_type text NOT NULL,
  title text NOT NULL DEFAULT 'Untitled project',
  project_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.skill_projects TO authenticated;
GRANT ALL ON public.skill_projects TO service_role;
ALTER TABLE public.skill_projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students manage own skill projects" ON public.skill_projects
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE INDEX skill_projects_owner_skill_updated_idx ON public.skill_projects (user_id, skill_id, updated_at DESC);