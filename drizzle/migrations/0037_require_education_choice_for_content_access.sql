DROP POLICY IF EXISTS "Students read their class books" ON public.school_books;
CREATE POLICY "Students read their class books" ON public.school_books FOR SELECT TO authenticated
USING (
  public.is_super_admin()
  OR (
    published
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = (select auth.uid())
        AND p.student_class = ANY (school_books.classes)
        AND p.education_type IN ('school', 'madrasa')
        AND p.education_type = school_books.education_type
    )
  )
);

DROP POLICY IF EXISTS "Students read verified sections for their class" ON public.school_book_sections;
CREATE POLICY "Students read verified sections for their class" ON public.school_book_sections FOR SELECT TO authenticated
USING (
  public.is_super_admin()
  OR (
    published AND verified
    AND EXISTS (
      SELECT 1 FROM public.school_books b
      JOIN public.profiles p ON p.user_id = (select auth.uid())
      WHERE b.id = school_book_sections.book_id
        AND b.published
        AND p.student_class = ANY (b.classes)
        AND p.education_type IN ('school', 'madrasa')
        AND b.education_type = p.education_type
    )
  )
);

DROP POLICY IF EXISTS "School content respects saved class and Board eligibility" ON public.app_content;
CREATE POLICY "School content respects saved class and Board eligibility" ON public.app_content AS RESTRICTIVE FOR SELECT TO authenticated
USING (
  public.is_super_admin()
  OR kind <> ALL (ARRAY['question_bank'::text, 'lesson'::text, 'model_test'::text, 'quiz'::text])
  OR (
    published
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = (select auth.uid())
        AND p.student_class = ANY (app_content.student_classes)
        AND p.education_type IN ('school', 'madrasa')
        AND (
          (app_content.school_book_id IS NULL AND p.education_type = 'school')
          OR EXISTS (
            SELECT 1 FROM public.school_books b
            WHERE b.id = app_content.school_book_id
              AND b.published
              AND p.student_class = ANY (b.classes)
              AND b.education_type = p.education_type
          )
        )
        AND (
          p.student_class = ANY (ARRAY[9, 10])
          OR NOT (
            lower(COALESCE(app_content.payload ->> 'source', '')) = 'board'
            OR NULLIF(app_content.payload ->> 'board', '') IS NOT NULL
            OR lower(COALESCE(app_content.payload ->> 'questionSource', '')) = 'board'
          )
        )
    )
  )
);

CREATE OR REPLACE FUNCTION public.get_my_school_content(_kind text DEFAULT NULL::text, _book_id text DEFAULT NULL::text)
RETURNS SETOF public.app_content
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT c.*
  FROM public.app_content c
  JOIN public.profiles p ON p.user_id = (select auth.uid())
  WHERE c.published
    AND p.student_class = ANY (c.student_classes)
    AND p.education_type IN ('school', 'madrasa')
    AND (_kind IS NULL OR c.kind = _kind)
    AND (_book_id IS NULL OR c.school_book_id = _book_id)
    AND (
      (c.school_book_id IS NULL AND p.education_type = 'school')
      OR EXISTS (
        SELECT 1 FROM public.school_books b
        WHERE b.id = c.school_book_id
          AND b.published
          AND p.student_class = ANY (b.classes)
          AND b.education_type = p.education_type
      )
    )
    AND (
      p.student_class = ANY (ARRAY[9, 10])
      OR NOT (
        lower(COALESCE(c.payload ->> 'source', '')) = 'board'
        OR NULLIF(c.payload ->> 'board', '') IS NOT NULL
        OR lower(COALESCE(c.payload ->> 'questionSource', '')) = 'board'
      )
    )
  ORDER BY c.created_at DESC
$$;

DROP POLICY IF EXISTS "Students read eligible published PDFs" ON public.pdf_documents;
CREATE POLICY "Students read eligible published PDFs" ON public.pdf_documents FOR SELECT TO authenticated
USING (
  public.is_super_admin()
  OR (
    published AND verified AND authorization_confirmed
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.user_id = (select auth.uid())
        AND p.student_class = pdf_documents.student_class
        AND p.education_type IN ('school', 'madrasa')
        AND p.education_type = pdf_documents.education_type
    )
  )
);

CREATE OR REPLACE FUNCTION public.can_read_pdf_document(_path text)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT public.is_super_admin() OR EXISTS (
    SELECT 1
    FROM public.pdf_documents d
    JOIN public.profiles p ON p.user_id = (select auth.uid())
    WHERE d.storage_path = _path
      AND d.published AND d.verified AND d.authorization_confirmed
      AND p.student_class = d.student_class
      AND p.education_type IN ('school', 'madrasa')
      AND p.education_type = d.education_type
  );
$$;