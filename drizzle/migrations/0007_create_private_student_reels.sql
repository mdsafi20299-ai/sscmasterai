CREATE TABLE public.student_reels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text NOT NULL,
  caption text NOT NULL DEFAULT '',
  file_path text NOT NULL,
  file_size bigint NOT NULL,
  mime_type text NOT NULL,
  duration_seconds integer,
  playlist_order integer NOT NULL DEFAULT 0,
  mind_map jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT student_reels_user_file_path_unique UNIQUE (user_id, file_path)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.student_reels TO authenticated;
GRANT ALL ON public.student_reels TO service_role;
ALTER TABLE public.student_reels ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students manage own reels" ON public.student_reels
  FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);
CREATE INDEX student_reels_owner_playlist_idx ON public.student_reels (user_id, playlist_order, created_at DESC);

CREATE POLICY "Students upload own reel files" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'student-reels' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
CREATE POLICY "Students read own reel files" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'student-reels' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
CREATE POLICY "Students update own reel files" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'student-reels' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text)
  WITH CHECK (bucket_id = 'student-reels' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
CREATE POLICY "Students delete own reel files" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'student-reels' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);