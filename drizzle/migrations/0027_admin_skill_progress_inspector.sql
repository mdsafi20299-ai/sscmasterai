CREATE OR REPLACE FUNCTION public.admin_list_skill_progress(
  _query text DEFAULT NULL,
  _limit integer DEFAULT 50,
  _offset integer DEFAULT 0
)
RETURNS TABLE (
  user_id uuid,
  full_name text,
  ssc_batch text,
  skill_id text,
  skill_name text,
  completed_lesson_ids text[],
  learning_seconds integer,
  updated_at timestamptz,
  active_projects bigint,
  submitted_practices bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_query text := btrim(COALESCE(_query, ''));
BEGIN
  IF NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'not authorized';
  END IF;
  IF _limit IS NULL OR _limit < 1 OR _limit > 100 OR _offset IS NULL OR _offset < 0 OR _offset > 100000 THEN
    RAISE EXCEPTION 'invalid_pagination';
  END IF;
  IF char_length(v_query) > 100 THEN
    RAISE EXCEPTION 'invalid_search';
  END IF;

  RETURN QUERY
  SELECT
    progress.user_id,
    COALESCE(profile.full_name, 'Student') AS full_name,
    profile.ssc_batch,
    progress.skill_id,
    COALESCE(catalog.name, progress.skill_id) AS skill_name,
    progress.completed_lesson_ids,
    progress.learning_seconds,
    progress.updated_at,
    (SELECT count(*)::bigint FROM public.skill_projects project WHERE project.user_id = progress.user_id AND project.skill_id = progress.skill_id),
    (SELECT count(*)::bigint FROM public.skill_practice_attempts attempt WHERE attempt.user_id = progress.user_id AND attempt.skill_id = progress.skill_id AND attempt.status = 'submitted')
  FROM public.skill_progress progress
  JOIN public.profiles profile ON profile.user_id = progress.user_id
  LEFT JOIN public.skill_catalog catalog ON catalog.skill_id = progress.skill_id
  WHERE v_query = ''
    OR COALESCE(profile.full_name, '') ILIKE '%' || v_query || '%'
    OR COALESCE(profile.ssc_batch, '') ILIKE '%' || v_query || '%'
  ORDER BY progress.updated_at DESC, progress.user_id, progress.skill_id
  LIMIT _limit OFFSET _offset;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_list_skill_progress(text, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_skill_progress(text, integer, integer) TO authenticated;