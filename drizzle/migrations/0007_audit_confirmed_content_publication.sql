CREATE OR REPLACE FUNCTION public.admin_publish_content(
  _kind text,
  _title text,
  _subject text,
  _description text,
  _payload jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_admin_id uuid := auth.uid();
  v_title text := btrim(COALESCE(_title, ''));
  v_id uuid;
BEGIN
  IF v_admin_id IS NULL OR NOT public.is_super_admin() THEN RAISE EXCEPTION 'Super Admin access required'; END IF;
  IF _kind NOT IN ('model_test', 'quiz', 'note', 'announcement', 'question_bank', 'lesson') THEN RAISE EXCEPTION 'content_kind_not_allowed'; END IF;
  IF char_length(v_title) < 1 OR char_length(v_title) > 120 OR char_length(COALESCE(_subject, '')) > 120 OR char_length(COALESCE(_description, '')) > 500 THEN RAISE EXCEPTION 'invalid_content_fields'; END IF;
  IF _payload IS NULL OR jsonb_typeof(_payload) <> 'object' OR _payload->>'kind' <> _kind OR _payload->>'title' <> v_title THEN RAISE EXCEPTION 'invalid_content_payload'; END IF;

  INSERT INTO public.app_content (kind, title, subject, description, payload, published, created_by)
    VALUES (_kind, v_title, NULLIF(btrim(COALESCE(_subject, '')), ''), NULLIF(btrim(COALESCE(_description, '')), ''), _payload, true, v_admin_id)
    RETURNING id INTO v_id;
  INSERT INTO public.admin_audit_logs (actor_user_id, action, resource_type, resource_id, reason, details)
    VALUES (v_admin_id, 'content.publish', 'app_content', v_id::text, 'Super Admin confirmed AI content draft', jsonb_build_object('kind', _kind, 'title', v_title));
  RETURN v_id;
END;
$function$;
REVOKE ALL ON FUNCTION public.admin_publish_content(text,text,text,text,jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_publish_content(text,text,text,text,jsonb) TO authenticated;