CREATE TABLE public.certificate_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  certificate_type text NOT NULL CHECK (certificate_type IN ('education','skill')),
  subject text NOT NULL CHECK (char_length(subject) BETWEEN 1 AND 120),
  status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress','submitted','expired')),
  total_questions integer NOT NULL DEFAULT 40,
  correct_count integer,
  grade text,
  passed boolean,
  started_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  submitted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX certificate_attempts_user_idx ON public.certificate_attempts (user_id, created_at DESC);
GRANT SELECT ON public.certificate_attempts TO authenticated;
GRANT ALL ON public.certificate_attempts TO service_role;
ALTER TABLE public.certificate_attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students read own certificate attempts" ON public.certificate_attempts
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Super admins read certificate attempts" ON public.certificate_attempts
  FOR SELECT TO authenticated USING (public.is_super_admin());

CREATE TABLE public.certificate_attempt_keys (
  attempt_id uuid PRIMARY KEY REFERENCES public.certificate_attempts(id) ON DELETE CASCADE,
  questions jsonb NOT NULL,
  submitted_answers jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.certificate_attempt_keys TO service_role;
ALTER TABLE public.certificate_attempt_keys ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.student_certificates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  certificate_code text NOT NULL UNIQUE DEFAULT ('SMA-' || to_char(now(),'YYYY') || '-' || upper(encode(extensions.gen_random_bytes(5),'hex'))),
  user_id uuid NOT NULL,
  attempt_id uuid NOT NULL UNIQUE REFERENCES public.certificate_attempts(id) ON DELETE CASCADE,
  certificate_type text NOT NULL CHECK (certificate_type IN ('education','skill')),
  subject text NOT NULL,
  full_name text NOT NULL CHECK (char_length(full_name) BETWEEN 2 AND 80),
  age text,
  student_class text,
  ssc_batch text,
  student_roll text,
  registration_no text,
  school text,
  district text,
  extra_info text,
  marks integer NOT NULL,
  total_marks integer NOT NULL DEFAULT 40,
  grade text NOT NULL,
  exam_date date NOT NULL,
  status text NOT NULL DEFAULT 'valid' CHECK (status IN ('valid','revoked')),
  issued_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX student_certificates_user_idx ON public.student_certificates (user_id, issued_at DESC);
GRANT SELECT ON public.student_certificates TO authenticated;
GRANT ALL ON public.student_certificates TO service_role;
ALTER TABLE public.student_certificates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students read own certificates" ON public.student_certificates
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Super admins read certificates" ON public.student_certificates
  FOR SELECT TO authenticated USING (public.is_super_admin());

CREATE OR REPLACE FUNCTION public.verify_certificate(_code text)
RETURNS TABLE (certificate_code text, full_name text, certificate_type text, subject text, grade text, marks integer, total_marks integer, exam_date date, issued_at timestamptz, status text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT c.certificate_code, c.full_name, c.certificate_type, c.subject, c.grade, c.marks, c.total_marks, c.exam_date, c.issued_at, c.status
  FROM public.student_certificates c
  WHERE c.certificate_code = upper(trim(_code))
  LIMIT 1
$$;
REVOKE EXECUTE ON FUNCTION public.verify_certificate(text) FROM public;
GRANT EXECUTE ON FUNCTION public.verify_certificate(text) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_set_certificate_status(_certificate_id uuid, _status text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'not_authorized'; END IF;
  IF _status NOT IN ('valid','revoked') THEN RAISE EXCEPTION 'invalid_status'; END IF;
  UPDATE public.student_certificates SET status = _status WHERE id = _certificate_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_set_certificate_status(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_certificate_status(uuid, text) TO authenticated, service_role;