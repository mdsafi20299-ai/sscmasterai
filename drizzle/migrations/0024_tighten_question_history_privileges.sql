REVOKE ALL ON TABLE public.question_generation_history FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.question_generation_history TO authenticated;
GRANT ALL ON public.question_generation_history TO service_role;