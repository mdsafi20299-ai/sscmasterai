CREATE TABLE public.pdf_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('guide_paper','board_paper')),
  title text NOT NULL CHECK (char_length(title) BETWEEN 2 AND 180),
  provider text,
  board text,
  year integer CHECK (year IS NULL OR year BETWEEN 1900 AND 2100),
  subject text NOT NULL CHECK (char_length(subject) BETWEEN 1 AND 160),
  student_class smallint NOT NULL CHECK (student_class BETWEEN 1 AND 10),
  education_type text NOT NULL CHECK (education_type IN ('school','madrasa')),
  storage_path text NOT NULL UNIQUE CHECK (storage_path ~ '^papers/[A-Za-z0-9._/-]+$' AND storage_path NOT LIKE '%..%'),
  file_name text NOT NULL CHECK (char_length(file_name) BETWEEN 1 AND 240),
  file_size bigint NOT NULL CHECK (file_size > 0 AND file_size <= 52428800),
  mime_type text NOT NULL DEFAULT 'application/pdf' CHECK (mime_type = 'application/pdf'),
  source_url text NOT NULL CHECK (source_url ~ '^https://'),
  authorization_confirmed boolean NOT NULL DEFAULT false,
  verified boolean NOT NULL DEFAULT false,
  published boolean NOT NULL DEFAULT false,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX pdf_documents_student_access_idx ON public.pdf_documents (student_class, education_type, kind, published);
CREATE INDEX pdf_documents_created_by_idx ON public.pdf_documents (created_by);
GRANT SELECT ON public.pdf_documents TO authenticated;
GRANT ALL ON public.pdf_documents TO service_role;
ALTER TABLE public.pdf_documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students read eligible published PDFs" ON public.pdf_documents FOR SELECT TO authenticated USING (
  public.is_super_admin() OR (
    published AND verified AND authorization_confirmed AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = (select auth.uid())
        AND p.student_class = pdf_documents.student_class
        AND coalesce(p.education_type, 'school') = pdf_documents.education_type
    )
  )
);

CREATE TABLE public.founder_profile (
  id text PRIMARY KEY DEFAULT 'main' CHECK (id = 'main'),
  content jsonb NOT NULL,
  published boolean NOT NULL DEFAULT true,
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.founder_profile TO authenticated;
GRANT ALL ON public.founder_profile TO service_role;
ALTER TABLE public.founder_profile ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users read published founder profile" ON public.founder_profile FOR SELECT TO authenticated USING (published OR public.is_super_admin());

INSERT INTO public.founder_profile (id, content, published) VALUES (
  'main',
  jsonb_build_object(
    'name', 'Safi Shekh',
    'banglaName', 'সাফি শেখ',
    'title', 'Founder • Developer • Innovator',
    'position', 'Founder & Creator of SSC Master AI',
    'country', 'Bangladesh',
    'location', 'Noakhali, Bangladesh',
    'industry', 'Artificial Intelligence & Education Technology',
    'biography', 'সাফি শেখ SSC Master AI-এর প্রতিষ্ঠাতা ও নির্মাতা। তিনি Artificial Intelligence, Software Development, Web Development এবং আধুনিক প্রযুক্তিতে আগ্রহী একজন তরুণ Technology Enthusiast। তাঁর লক্ষ্য প্রযুক্তির সাহায্যে শিক্ষাকে সহজ, স্মার্ট ও সবার জন্য সহজলভ্য করা।',
    'vision', 'To make education and digital experiences smarter and more accessible through Artificial Intelligence.',
    'mission', 'Develop useful AI products, modern software and accessible educational technology.',
    'message', 'আমার লক্ষ্য শুধু একটি ওয়েবসাইট তৈরি করা নয়; বরং এমন একটি প্রযুক্তিনির্ভর প্ল্যাটফর্ম তৈরি করা, যা মানুষের বাস্তব জীবনে কাজে আসবে। Artificial Intelligence এবং আধুনিক প্রযুক্তির মাধ্যমে শিক্ষা ও ডিজিটাল অভিজ্ঞতাকে আরও উন্নত করাই আমার স্বপ্ন।',
    'interests', jsonb_build_array('Artificial Intelligence','Machine Learning','Software Engineering','Web & App Development','Prompt Engineering','AI Product Development','UI/UX Design','Technology Innovation','Digital Innovation','AI Automation','Gaming Technology','Entrepreneurship'),
    'projects', jsonb_build_array(
      jsonb_build_object('name','SSC Master AI','description','AI-powered education platform with study chat, voice assistant, question practice, model tests, skills and certificates.','status','Live product'),
      jsonb_build_object('name','SHEKH PRO','description','AI-powered browser extension concept for prompt generation and development workflows.','status','Concept'),
      jsonb_build_object('name','OMNEX','description','Modern AI assistant and conversational platform concept.','status','Concept'),
      jsonb_build_object('name','ZERO.AII','description','Personal AI assistant with memory and multi-model integration concept.','status','Concept'),
      jsonb_build_object('name','AGENT BUILD AI','description','AI Agent building and automation concept.','status','Concept'),
      jsonb_build_object('name','DEAD ZONE X','description','Gaming-related creative project.','status','Creative project'),
      jsonb_build_object('name','TITAN ARENA','description','Gaming-related creative project.','status','Creative project')
    ),
    'journey', jsonb_build_object('platform','Lovable AI','credits','210 Credits','estimatedValue','৳6,500','period','7–9 Months','category','EdTech & AI','audience','Students','market','Bangladesh')
  ),
  true
);

CREATE OR REPLACE FUNCTION public.can_read_pdf_document(_path text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT public.is_super_admin() OR EXISTS (
    SELECT 1 FROM public.pdf_documents d
    JOIN public.profiles p ON p.user_id = (select auth.uid())
    WHERE d.storage_path = _path
      AND d.published AND d.verified AND d.authorization_confirmed
      AND p.student_class = d.student_class
      AND coalesce(p.education_type, 'school') = d.education_type
  );
$$;
REVOKE EXECUTE ON FUNCTION public.can_read_pdf_document(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.can_read_pdf_document(text) TO authenticated, service_role;

CREATE POLICY "Authorized users read education PDFs" ON storage.objects FOR SELECT TO authenticated USING (
  bucket_id = 'education-pdfs' AND (public.is_super_admin() OR (select public.can_read_pdf_document(name)))
);
CREATE POLICY "Super Admin uploads education PDFs" ON storage.objects FOR INSERT TO authenticated WITH CHECK (
  bucket_id = 'education-pdfs' AND public.is_super_admin() AND name ~ '^papers/[A-Za-z0-9._/-]+$' AND name NOT LIKE '%..%'
);
CREATE POLICY "Super Admin updates education PDFs" ON storage.objects FOR UPDATE TO authenticated USING (
  bucket_id = 'education-pdfs' AND public.is_super_admin()
) WITH CHECK (
  bucket_id = 'education-pdfs' AND public.is_super_admin()
);
CREATE POLICY "Super Admin deletes education PDFs" ON storage.objects FOR DELETE TO authenticated USING (
  bucket_id = 'education-pdfs' AND public.is_super_admin()
);

CREATE OR REPLACE FUNCTION public.admin_create_pdf_document(
  _kind text, _title text, _provider text, _board text, _year integer,
  _subject text, _student_class smallint, _education_type text,
  _storage_path text, _file_name text, _file_size bigint,
  _source_url text, _authorization_confirmed boolean,
  _verified boolean, _published boolean
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE result uuid;
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'not_authorized'; END IF;
  IF _kind NOT IN ('guide_paper','board_paper') OR btrim(_title) = '' OR btrim(_subject) = '' THEN RAISE EXCEPTION 'invalid_pdf_metadata'; END IF;
  IF _student_class NOT BETWEEN 1 AND 10 OR _education_type NOT IN ('school','madrasa') THEN RAISE EXCEPTION 'invalid_class_scope'; END IF;
  IF (_kind = 'guide_paper' AND (_student_class = 10 OR btrim(coalesce(_provider,'')) = '')) OR (_kind = 'board_paper' AND (_student_class <> 10 OR btrim(coalesce(_board,'')) = '')) THEN RAISE EXCEPTION 'invalid_paper_scope'; END IF;
  IF _storage_path !~ '^papers/[A-Za-z0-9._/-]+$' OR _storage_path LIKE '%..%' OR _file_size <= 0 OR _file_size > 52428800 THEN RAISE EXCEPTION 'invalid_pdf_file'; END IF;
  IF _source_url !~ '^https://' OR NOT _authorization_confirmed THEN RAISE EXCEPTION 'source_and_authorization_required'; END IF;
  IF _published AND NOT _verified THEN RAISE EXCEPTION 'verification_required'; END IF;
  INSERT INTO public.pdf_documents (kind,title,provider,board,year,subject,student_class,education_type,storage_path,file_name,file_size,source_url,authorization_confirmed,verified,published,created_by)
  VALUES (_kind,btrim(_title),nullif(btrim(coalesce(_provider,'')),''),nullif(btrim(coalesce(_board,'')),''),_year,btrim(_subject),_student_class,_education_type,_storage_path,_file_name,_file_size,_source_url,_authorization_confirmed,_verified,_published,(select auth.uid())) RETURNING id INTO result;
  INSERT INTO public.admin_audit_logs(actor_user_id,action,resource_type,resource_id,details) VALUES ((select auth.uid()),'pdf_document_create','pdf_documents',result::text,jsonb_build_object('kind',_kind,'class',_student_class,'published',_published));
  RETURN result;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.admin_create_pdf_document(text,text,text,text,integer,text,smallint,text,text,text,bigint,text,boolean,boolean,boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_create_pdf_document(text,text,text,text,integer,text,smallint,text,text,text,bigint,text,boolean,boolean,boolean) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_set_pdf_document_status(_id uuid, _verified boolean, _published boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'not_authorized'; END IF;
  IF _published AND NOT _verified THEN RAISE EXCEPTION 'verification_required'; END IF;
  UPDATE public.pdf_documents SET verified=_verified, published=_published, updated_at=now() WHERE id=_id AND authorization_confirmed;
  IF NOT FOUND THEN RAISE EXCEPTION 'pdf_document_not_found'; END IF;
  INSERT INTO public.admin_audit_logs(actor_user_id,action,resource_type,resource_id,details) VALUES ((select auth.uid()),'pdf_document_status','pdf_documents',_id::text,jsonb_build_object('verified',_verified,'published',_published));
END;
$$;
REVOKE EXECUTE ON FUNCTION public.admin_set_pdf_document_status(uuid,boolean,boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_pdf_document_status(uuid,boolean,boolean) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_save_founder_profile(_content jsonb, _published boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'not_authorized'; END IF;
  IF _content IS NULL OR jsonb_typeof(_content) <> 'object' OR btrim(coalesce(_content->>'name','')) = '' OR btrim(coalesce(_content->>'biography','')) = '' OR pg_column_size(_content) > 102400 THEN RAISE EXCEPTION 'invalid_founder_profile'; END IF;
  INSERT INTO public.founder_profile(id,content,published,updated_by,updated_at) VALUES ('main',_content,_published,(select auth.uid()),now())
  ON CONFLICT (id) DO UPDATE SET content=excluded.content,published=excluded.published,updated_by=excluded.updated_by,updated_at=now();
  INSERT INTO public.admin_audit_logs(actor_user_id,action,resource_type,resource_id,details) VALUES ((select auth.uid()),'founder_profile_save','founder_profile','main',jsonb_build_object('published',_published));
END;
$$;
REVOKE EXECUTE ON FUNCTION public.admin_save_founder_profile(jsonb,boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_save_founder_profile(jsonb,boolean) TO authenticated, service_role;
