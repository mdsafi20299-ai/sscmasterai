CREATE OR REPLACE FUNCTION public.admin_create_education_lesson(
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
  INSERT INTO public.app_content (kind, title, subject, description, payload, published, created_by)
    VALUES ('lesson', v_title, NULLIF(btrim(COALESCE(_subject, '')), ''), NULLIF(btrim(COALESCE(_description, '')), ''), _payload, COALESCE(_published, false), v_admin_id)
    RETURNING id INTO v_id;
  INSERT INTO public.admin_audit_logs (actor_user_id, action, resource_type, resource_id, reason, details)
    VALUES (
      v_admin_id,
      CASE WHEN COALESCE(_published, false) THEN 'education_lesson.publish' ELSE 'education_lesson.create_draft' END,
      'app_content',
      v_id::text,
      'Super Admin managed Education Lab lesson',
      jsonb_build_object('title', v_title, 'subject', _subject, 'published', COALESCE(_published, false))
    );
  RETURN v_id;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_create_education_lesson(text, text, text, jsonb, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_create_education_lesson(text, text, text, jsonb, boolean) TO authenticated;