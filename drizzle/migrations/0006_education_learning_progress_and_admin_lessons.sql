CREATE TABLE public.education_learning_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  lesson_id text NOT NULL,
  completed_at timestamp with time zone,
  bookmarked boolean NOT NULL DEFAULT false,
  quiz_score smallint,
  last_opened_at timestamp with time zone NOT NULL DEFAULT now(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT education_learning_progress_quiz_score_range CHECK (quiz_score IS NULL OR (quiz_score >= 0 AND quiz_score <= 100)),
  CONSTRAINT education_learning_progress_user_lesson_unique UNIQUE (user_id, lesson_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.education_learning_progress TO authenticated;
GRANT ALL ON public.education_learning_progress TO service_role;
ALTER TABLE public.education_learning_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students manage only their own education progress"
  ON public.education_learning_progress
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.admin_list_education_lessons()
RETURNS TABLE (
  id uuid,
  title text,
  subject text,
  description text,
  payload jsonb,
  published boolean,
  created_at timestamp with time zone,
  updated_at timestamp with time zone
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'Super Admin access required';
  END IF;
  RETURN QUERY
    SELECT c.id, c.title, c.subject, c.description, c.payload, c.published, c.created_at, c.updated_at
    FROM public.app_content AS c
    WHERE c.kind = 'lesson' AND c.payload->>'domain' = 'education_lab'
    ORDER BY c.updated_at DESC;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_list_education_lessons() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_list_education_lessons() TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_upsert_education_lesson(
  _id uuid,
  _title text,
  _subject text,
  _description text,
  _payload jsonb,
  _published boolean
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_admin_id uuid := auth.uid();
  v_title text := btrim(COALESCE(_title, ''));
  v_id uuid;
  v_action text;
BEGIN
  IF v_admin_id IS NULL OR NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'Super Admin access required';
  END IF;
  IF char_length(v_title) < 1 OR char_length(v_title) > 120
    OR char_length(COALESCE(_subject, '')) > 120
    OR char_length(COALESCE(_description, '')) > 500 THEN
    RAISE EXCEPTION 'invalid_content_fields';
  END IF;
  IF _payload IS NULL OR jsonb_typeof(_payload) <> 'object'
    OR _payload->>'domain' IS DISTINCT FROM 'education_lab'
    OR _payload->>'kind' IS DISTINCT FROM 'lesson'
    OR _payload->>'title' IS DISTINCT FROM v_title THEN
    RAISE EXCEPTION 'invalid_education_lesson_payload';
  END IF;
  IF _id IS NULL THEN
    INSERT INTO public.app_content (kind, title, subject, description, payload, published, created_by)
      VALUES ('lesson', v_title, NULLIF(btrim(COALESCE(_subject, '')), ''), NULLIF(btrim(COALESCE(_description, '')), ''), _payload, COALESCE(_published, false), v_admin_id)
      RETURNING id INTO v_id;
    v_action := CASE WHEN COALESCE(_published, false) THEN 'education_lesson.publish' ELSE 'education_lesson.create_draft' END;
  ELSE
    UPDATE public.app_content AS c
      SET title = v_title,
          subject = NULLIF(btrim(COALESCE(_subject, '')), ''),
          description = NULLIF(btrim(COALESCE(_description, '')), ''),
          payload = _payload,
          published = COALESCE(_published, false),
          updated_at = now()
      WHERE c.id = _id AND c.kind = 'lesson' AND c.payload->>'domain' = 'education_lab'
      RETURNING c.id INTO v_id;
    IF v_id IS NULL THEN
      RAISE EXCEPTION 'education_lesson_not_found';
    END IF;
    v_action := CASE WHEN COALESCE(_published, false) THEN 'education_lesson.update' ELSE 'education_lesson.unpublish' END;
  END IF;
  INSERT INTO public.admin_audit_logs (actor_user_id, action, resource_type, resource_id, reason, details)
    VALUES (v_admin_id, v_action, 'app_content', v_id::text, 'Super Admin managed Education Lab lesson', jsonb_build_object('title', v_title, 'subject', _subject, 'published', COALESCE(_published, false)));
  RETURN v_id;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_upsert_education_lesson(uuid, text, text, text, jsonb, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_upsert_education_lesson(uuid, text, text, text, jsonb, boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_delete_education_lesson(_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_admin_id uuid := auth.uid();
  v_title text;
BEGIN
  IF v_admin_id IS NULL OR NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'Super Admin access required';
  END IF;
  SELECT c.title INTO v_title
    FROM public.app_content AS c
    WHERE c.id = _id AND c.kind = 'lesson' AND c.payload->>'domain' = 'education_lab'
    FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'education_lesson_not_found';
  END IF;
  DELETE FROM public.app_content AS c
    WHERE c.id = _id AND c.kind = 'lesson' AND c.payload->>'domain' = 'education_lab';
  INSERT INTO public.admin_audit_logs (actor_user_id, action, resource_type, resource_id, reason, details)
    VALUES (v_admin_id, 'education_lesson.delete', 'app_content', _id::text, 'Super Admin deleted Education Lab lesson', jsonb_build_object('title', v_title));
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_delete_education_lesson(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_delete_education_lesson(uuid) TO authenticated;