DROP POLICY "Authenticated users can view Reels profile cards" ON public.reels_profiles;
CREATE POLICY "Authenticated users can view Reels profile cards" ON public.reels_profiles
FOR SELECT TO authenticated
USING (
  (select auth.uid()) = user_id
  OR NOT EXISTS (SELECT 1 FROM public.reels_blocks b WHERE b.blocker_id = reels_profiles.user_id AND b.blocked_id = (select auth.uid()))
);

DROP POLICY "Owners and authorized viewers read social media" ON storage.objects;
CREATE POLICY "Owners and authorized viewers read social media" ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'ssc-social-media' AND (
    (storage.foldername(name))[1] = (select auth.uid())::text
    OR ((storage.foldername(name))[1] = 'inbox' AND EXISTS (
      SELECT 1 FROM public.reels_conversations c
      WHERE c.id::text = (storage.foldername(objects.name))[2]
        AND ((select auth.uid()) = c.participant_a OR (select auth.uid()) = c.participant_b)))
    OR EXISTS (
      SELECT 1 FROM public.reels_profiles p
      WHERE p.avatar_path = objects.name
        AND NOT EXISTS (SELECT 1 FROM public.reels_blocks b WHERE b.blocker_id = p.user_id AND b.blocked_id = (select auth.uid())))
    OR EXISTS (
      SELECT 1 FROM public.reels_videos v
      WHERE v.storage_path = objects.name AND v.status = 'published'
        AND NOT EXISTS (SELECT 1 FROM public.reels_blocks b WHERE b.blocker_id = v.user_id AND b.blocked_id = (select auth.uid()))
        AND (v.privacy = 'public' OR (v.privacy = 'followers' AND EXISTS (
          SELECT 1 FROM public.reels_followers f WHERE f.follower_id = (select auth.uid()) AND f.followed_id = v.user_id))))
    OR EXISTS (
      SELECT 1 FROM public.reels_stories s
      WHERE s.storage_path = objects.name AND s.expires_at > now()
        AND NOT EXISTS (SELECT 1 FROM public.reels_blocks b WHERE b.blocker_id = s.user_id AND b.blocked_id = (select auth.uid()))
        AND (s.privacy = 'public' OR (s.privacy = 'followers' AND EXISTS (
          SELECT 1 FROM public.reels_followers f WHERE f.follower_id = (select auth.uid()) AND f.followed_id = s.user_id))))
  )
);