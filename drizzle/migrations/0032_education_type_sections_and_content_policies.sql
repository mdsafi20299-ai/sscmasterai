DROP POLICY "Students read verified sections for their class" ON public.school_book_sections;
CREATE POLICY "Students read verified sections for their class" ON public.school_book_sections FOR SELECT TO authenticated
USING (public.is_super_admin() OR (published AND verified AND EXISTS (
  SELECT 1 FROM public.school_books b JOIN public.profiles p ON p.user_id = auth.uid()
  WHERE b.id = school_book_sections.book_id AND b.published AND p.student_class = ANY (b.classes)
    AND b.education_type = COALESCE(p.education_type, 'school'))));

DROP POLICY "School content respects saved class and Board eligibility" ON public.app_content;
CREATE POLICY "School content respects saved class and Board eligibility" ON public.app_content FOR SELECT TO authenticated
USING (public.is_super_admin() OR (kind <> ALL (ARRAY['question_bank'::text, 'lesson'::text, 'model_test'::text, 'quiz'::text])) OR (published AND EXISTS (
  SELECT 1 FROM public.profiles p
  WHERE p.user_id = auth.uid() AND p.student_class = ANY (app_content.student_classes)
    AND ((app_content.school_book_id IS NULL AND COALESCE(p.education_type, 'school') = 'school') OR EXISTS (
      SELECT 1 FROM public.school_books b
      WHERE b.id = app_content.school_book_id AND b.published AND p.student_class = ANY (b.classes)
        AND b.education_type = COALESCE(p.education_type, 'school')))
    AND (p.student_class = ANY (ARRAY[9, 10]) OR NOT (lower(COALESCE(app_content.payload ->> 'source', '')) = 'board' OR NULLIF(app_content.payload ->> 'board', '') IS NOT NULL OR lower(COALESCE(app_content.payload ->> 'questionSource', '')) = 'board')))));