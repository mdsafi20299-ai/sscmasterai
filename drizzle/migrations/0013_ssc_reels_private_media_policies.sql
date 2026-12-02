CREATE POLICY "Owners and authorized viewers read social media" ON storage.objects FOR SELECT TO authenticated USING (
  bucket_id = 'ssc-social-media' AND (
    (storage.foldername(name))[1] = auth.uid()::text OR
    ((storage.foldername(name))[1] = 'inbox' AND EXISTS (
      SELECT 1 FROM public.reels_conversations c
      WHERE c.id::text = (storage.foldername(name))[2] AND auth.uid() IN (c.participant_a, c.participant_b)
    )) OR
    EXISTS (SELECT 1 FROM public.reels_profiles p WHERE p.avatar_path = name) OR
    EXISTS (
      SELECT 1 FROM public.reels_videos v WHERE v.storage_path = name AND v.status = 'published' AND (
        v.privacy = 'public' OR (v.privacy = 'followers' AND EXISTS (SELECT 1 FROM public.reels_followers f WHERE f.follower_id = auth.uid() AND f.followed_id = v.user_id))
      )
    ) OR
    EXISTS (
      SELECT 1 FROM public.reels_stories s WHERE s.storage_path = name AND s.expires_at > now() AND (
        s.privacy = 'public' OR (s.privacy = 'followers' AND EXISTS (SELECT 1 FROM public.reels_followers f WHERE f.follower_id = auth.uid() AND f.followed_id = s.user_id))
      )
    )
  )
);
CREATE POLICY "Users upload their own social media" ON storage.objects FOR INSERT TO authenticated WITH CHECK (
  bucket_id = 'ssc-social-media' AND (
    (storage.foldername(name))[1] = auth.uid()::text OR
    ((storage.foldername(name))[1] = 'inbox' AND (storage.foldername(name))[3] = auth.uid()::text AND EXISTS (
      SELECT 1 FROM public.reels_conversations c WHERE c.id::text = (storage.foldername(name))[2] AND auth.uid() IN (c.participant_a, c.participant_b)
    ))
  )
);
CREATE POLICY "Users update their own social media" ON storage.objects FOR UPDATE TO authenticated USING (
  bucket_id = 'ssc-social-media' AND ((storage.foldername(name))[1] = auth.uid()::text OR ((storage.foldername(name))[1] = 'inbox' AND (storage.foldername(name))[3] = auth.uid()::text))
) WITH CHECK (
  bucket_id = 'ssc-social-media' AND ((storage.foldername(name))[1] = auth.uid()::text OR ((storage.foldername(name))[1] = 'inbox' AND (storage.foldername(name))[3] = auth.uid()::text))
);
CREATE POLICY "Users delete their own social media" ON storage.objects FOR DELETE TO authenticated USING (
  bucket_id = 'ssc-social-media' AND ((storage.foldername(name))[1] = auth.uid()::text OR ((storage.foldername(name))[1] = 'inbox' AND (storage.foldername(name))[3] = auth.uid()::text))
);