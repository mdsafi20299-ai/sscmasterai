ALTER TABLE public.reels_videos ADD COLUMN thumbnail_path text;
CREATE POLICY "Owners and authorized viewers read Reels thumbnails" ON storage.objects FOR SELECT TO authenticated USING (
  bucket_id = 'ssc-social-media' AND EXISTS (
    SELECT 1 FROM public.reels_videos v
    WHERE v.thumbnail_path = name AND (
      v.user_id = auth.uid() OR public.is_super_admin() OR (v.status = 'published' AND (
        v.privacy = 'public' OR (v.privacy = 'followers' AND EXISTS (
          SELECT 1 FROM public.reels_followers f WHERE f.follower_id = auth.uid() AND f.followed_id = v.user_id
        ))
      ))
    )
  )
);