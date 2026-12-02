GRANT SELECT, INSERT, UPDATE, DELETE ON public.music_singers TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.music_songs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.music_albums TO authenticated;
CREATE POLICY "Super Admins manage the official music singers" ON public.music_singers FOR ALL TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());
CREATE POLICY "Super Admins manage official music songs" ON public.music_songs FOR ALL TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());
CREATE POLICY "Super Admins manage music albums" ON public.music_albums FOR ALL TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());
CREATE POLICY "Super Admins view all Reels posts" ON public.reels_videos FOR SELECT TO authenticated USING (public.is_super_admin());
CREATE POLICY "Super Admins read all reported content previews" ON storage.objects FOR SELECT TO authenticated USING (
  bucket_id = 'ssc-social-media' AND public.is_super_admin() AND EXISTS (
    SELECT 1 FROM public.reels_videos v WHERE v.storage_path = name
  )
);
ALTER TABLE public.music_songs ADD CONSTRAINT music_songs_official_video_source CHECK (
  video_id ~ '^[A-Za-z0-9_-]{11}$' AND source_url = 'https://www.youtube.com/watch?v=' || video_id
);
ALTER TABLE public.music_singers ADD CONSTRAINT music_singers_channel_url_official CHECK (
  channel_url LIKE 'https://www.youtube.com/%' OR channel_url LIKE 'https://youtube.com/%'
);