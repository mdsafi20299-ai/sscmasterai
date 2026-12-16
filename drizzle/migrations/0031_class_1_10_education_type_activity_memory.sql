ALTER TABLE public.profiles ADD COLUMN education_type text;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_education_type_check CHECK (education_type IS NULL OR education_type IN ('school','madrasa'));
ALTER TABLE public.profiles DROP CONSTRAINT profiles_student_class_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_student_class_check CHECK (student_class >= 1 AND student_class <= 10);

ALTER TABLE public.school_books ADD COLUMN education_type text NOT NULL DEFAULT 'school';
ALTER TABLE public.school_books ADD CONSTRAINT school_books_education_type_check CHECK (education_type IN ('school','madrasa'));
ALTER TABLE public.school_books DROP CONSTRAINT school_books_classes_check;
ALTER TABLE public.school_books ADD CONSTRAINT school_books_classes_check CHECK (classes <@ ARRAY[1,2,3,4,5,6,7,8,9,10]::smallint[] AND cardinality(classes) > 0);
CREATE INDEX school_books_education_type_idx ON public.school_books (education_type);

DROP POLICY "Students read their class books" ON public.school_books;
CREATE POLICY "Students read their class books" ON public.school_books FOR SELECT TO authenticated
USING (public.is_super_admin() OR (published AND EXISTS (
  SELECT 1 FROM public.profiles p
  WHERE p.user_id = auth.uid() AND p.student_class = ANY (school_books.classes)
    AND COALESCE(p.education_type, 'school') = school_books.education_type)));

CREATE OR REPLACE FUNCTION public.get_my_school_content(_kind text DEFAULT NULL::text, _book_id text DEFAULT NULL::text)
 RETURNS SETOF app_content
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ SELECT c.* FROM public.app_content c JOIN public.profiles p ON p.user_id=auth.uid() WHERE c.published AND p.student_class=ANY(c.student_classes) AND (_kind IS NULL OR c.kind=_kind) AND (_book_id IS NULL OR c.school_book_id=_book_id) AND ((c.school_book_id IS NULL AND COALESCE(p.education_type,'school')='school') OR EXISTS(SELECT 1 FROM public.school_books b WHERE b.id=c.school_book_id AND b.published AND p.student_class=ANY(b.classes) AND b.education_type=COALESCE(p.education_type,'school'))) AND (p.student_class IN (9,10) OR NOT (lower(coalesce(c.payload->>'source',''))='board' OR nullif(c.payload->>'board','') IS NOT NULL OR lower(coalesce(c.payload->>'questionSource',''))='board')) ORDER BY c.created_at DESC $function$;

CREATE OR REPLACE FUNCTION public.handle_new_profile()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE registration_age smallint; age_text text := NEW.raw_user_meta_data ->> 'age'; class_text text := NEW.raw_user_meta_data ->> 'student_class'; roll_text text := NEW.raw_user_meta_data ->> 'student_roll'; education_text text := NEW.raw_user_meta_data ->> 'education_type'; registration_class smallint; registration_roll integer; registration_education text;
BEGIN
IF age_text ~ '^[0-9]{1,3}$' THEN registration_age := age_text::smallint; IF registration_age < 18 OR registration_age > 120 THEN registration_age := NULL; END IF; END IF;
IF class_text IS NOT NULL THEN IF class_text !~ '^(1|2|3|4|5|6|7|8|9|10)$' THEN RAISE EXCEPTION 'Class must be between 1 and 10'; END IF; registration_class := class_text::smallint; END IF;
IF roll_text IS NOT NULL THEN IF roll_text !~ '^[0-9]{1,10}$' OR roll_text::bigint < 1 OR roll_text::bigint > 2147483647 THEN RAISE EXCEPTION 'Roll must be a positive whole number'; END IF; registration_roll := roll_text::integer; END IF;
IF education_text IN ('school','madrasa') THEN registration_education := education_text; END IF;
INSERT INTO public.profiles (user_id, full_name, ssc_batch, phone, avatar_url, age, student_class, student_roll, education_type) VALUES (NEW.id, nullif(btrim(NEW.raw_user_meta_data ->> 'full_name'), ''), nullif(btrim(NEW.raw_user_meta_data ->> 'ssc_batch'), ''), nullif(btrim(NEW.raw_user_meta_data ->> 'phone'), ''), nullif(NEW.raw_user_meta_data ->> 'avatar_url', ''), registration_age, registration_class, registration_roll, registration_education) ON CONFLICT (user_id) DO NOTHING;
RETURN NEW; END; $function$;

CREATE TABLE public.learning_activity (
  user_id uuid NOT NULL,
  screen_id text NOT NULL CHECK (screen_id ~ '^[a-z0-9-]{1,40}$'),
  visits integer NOT NULL DEFAULT 1,
  last_visited_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, screen_id)
);
GRANT SELECT, DELETE ON public.learning_activity TO authenticated;
GRANT ALL ON public.learning_activity TO service_role;
ALTER TABLE public.learning_activity ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students read their own activity" ON public.learning_activity FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "Students delete their own activity" ON public.learning_activity FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);

CREATE OR REPLACE FUNCTION public.record_screen_visit(_screen text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE caller uuid := auth.uid();
BEGIN
  IF caller IS NULL OR _screen IS NULL OR _screen !~ '^[a-z0-9-]{1,40}$' THEN RETURN; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE user_id = caller AND (preferences ->> 'aiMemoryEnabled') = 'true') THEN RETURN; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.learning_activity WHERE user_id = caller AND screen_id = _screen)
     AND (SELECT count(*) FROM public.learning_activity WHERE user_id = caller) >= 60 THEN RETURN; END IF;
  INSERT INTO public.learning_activity (user_id, screen_id) VALUES (caller, _screen)
  ON CONFLICT (user_id, screen_id) DO UPDATE SET visits = public.learning_activity.visits + 1, last_visited_at = now()
  WHERE public.learning_activity.last_visited_at < now() - interval '2 minutes';
END; $function$;
REVOKE ALL ON FUNCTION public.record_screen_visit(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_screen_visit(text) TO authenticated;