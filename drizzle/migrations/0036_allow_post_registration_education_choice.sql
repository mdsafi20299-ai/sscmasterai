CREATE OR REPLACE FUNCTION public.protect_student_scope_changes()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF (NEW.student_class IS DISTINCT FROM OLD.student_class OR NEW.education_type IS DISTINCT FROM OLD.education_type)
     AND (select auth.uid()) IS NOT NULL
     AND coalesce(current_setting('app.student_scope_change', true), '') <> 'admin'
     AND NOT (OLD.student_class IS NULL AND OLD.education_type IS NULL)
     AND NOT (
       OLD.education_type IS NULL
       AND NEW.education_type IN ('school', 'madrasa')
       AND NEW.student_class IS NOT DISTINCT FROM OLD.student_class
     ) THEN
    RAISE EXCEPTION 'student_scope_locked' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;