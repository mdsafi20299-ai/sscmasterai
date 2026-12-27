ALTER TABLE public.profiles
  ADD COLUMN student_group text;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_student_group_check
  CHECK (
    student_group IS NULL
    OR (
      student_group IN ('science', 'arts', 'commerce')
      AND student_class IN (9, 10)
      AND education_type = 'school'
    )
  );

CREATE OR REPLACE FUNCTION public.protect_student_scope_changes()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF (select auth.uid()) IS NOT NULL
     AND coalesce(current_setting('app.student_scope_change', true), '') <> 'admin' THEN
    IF (NEW.student_class IS DISTINCT FROM OLD.student_class OR NEW.education_type IS DISTINCT FROM OLD.education_type)
       AND NOT (OLD.student_class IS NULL AND OLD.education_type IS NULL)
       AND NOT (
         OLD.education_type IS NULL
         AND NEW.education_type IN ('school', 'madrasa')
         AND NEW.student_class IS NOT DISTINCT FROM OLD.student_class
       ) THEN
      RAISE EXCEPTION 'student_scope_locked' USING ERRCODE = '42501';
    END IF;

    IF NEW.student_group IS DISTINCT FROM OLD.student_group
       AND NOT (
         OLD.student_group IS NULL
         AND NEW.student_group IN ('science', 'arts', 'commerce')
         AND NEW.student_class IN (9, 10)
         AND NEW.education_type = 'school'
         AND NEW.student_class IS NOT DISTINCT FROM OLD.student_class
         AND NEW.education_type IS NOT DISTINCT FROM OLD.education_type
       ) THEN
      RAISE EXCEPTION 'student_group_locked' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_protect_student_scope ON public.profiles;
CREATE TRIGGER profiles_protect_student_scope
BEFORE UPDATE OF student_class, education_type, student_group ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.protect_student_scope_changes();

CREATE OR REPLACE FUNCTION public.admin_set_student_scope(_user_id uuid, _student_class smallint, _education_type text, _reason text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE previous_class smallint; previous_type text;
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'not_authorized'; END IF;
  IF _student_class NOT BETWEEN 1 AND 10 OR _education_type NOT IN ('school','madrasa') THEN RAISE EXCEPTION 'invalid_student_scope'; END IF;
  IF char_length(btrim(coalesce(_reason,''))) < 5 OR char_length(_reason) > 300 THEN RAISE EXCEPTION 'reason_required'; END IF;
  SELECT student_class, education_type INTO previous_class, previous_type FROM public.profiles WHERE user_id = _user_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'profile_not_found'; END IF;
  PERFORM set_config('app.student_scope_change', 'admin', true);
  UPDATE public.profiles SET student_class = _student_class, education_type = _education_type,
    student_group = CASE WHEN _student_class IN (9,10) AND _education_type = 'school' THEN student_group ELSE NULL END
    WHERE user_id = _user_id;
  PERFORM set_config('app.student_scope_change', '', true);
  INSERT INTO public.admin_audit_logs(actor_user_id, action, resource_type, resource_id, details)
  VALUES ((select auth.uid()), 'student_scope_change', 'profiles', _user_id::text,
    jsonb_build_object('previous_class', previous_class, 'previous_education_type', previous_type, 'class', _student_class, 'education_type', _education_type, 'reason', btrim(_reason)));
END;
$$;
