CREATE OR REPLACE FUNCTION public.can_read_social_media(_path text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
SELECT auth.uid() IS NOT NULL AND (
 split_part(_path,'/',1)=auth.uid()::text
 OR EXISTS (SELECT 1 FROM public.reels_profiles p WHERE p.avatar_path=_path AND split_part(_path,'/',1)=p.user_id::text AND NOT EXISTS (SELECT 1 FROM public.reels_blocks b WHERE b.blocker_id=p.user_id AND b.blocked_id=auth.uid()))
 OR EXISTS (SELECT 1 FROM public.reels_videos v WHERE (v.storage_path=_path OR v.thumbnail_path=_path) AND split_part(_path,'/',1)=v.user_id::text AND (v.user_id=auth.uid() OR public.is_super_admin() OR (v.status='published' AND NOT EXISTS (SELECT 1 FROM public.reels_blocks b WHERE b.blocker_id=v.user_id AND b.blocked_id=auth.uid()) AND (v.privacy='public' OR (v.privacy='followers' AND EXISTS (SELECT 1 FROM public.reels_followers f WHERE f.follower_id=auth.uid() AND f.followed_id=v.user_id))))))
 OR EXISTS (SELECT 1 FROM public.reels_stories s WHERE s.storage_path=_path AND split_part(_path,'/',1)=s.user_id::text AND (s.user_id=auth.uid() OR (s.expires_at>now() AND NOT EXISTS (SELECT 1 FROM public.reels_blocks b WHERE b.blocker_id=s.user_id AND b.blocked_id=auth.uid()) AND (s.privacy='public' OR (s.privacy='followers' AND EXISTS (SELECT 1 FROM public.reels_followers f WHERE f.follower_id=auth.uid() AND f.followed_id=s.user_id))))))
 OR EXISTS (SELECT 1 FROM public.reels_messages m JOIN public.reels_conversations c ON c.id=m.conversation_id WHERE m.attachment_path=_path AND split_part(_path,'/',1)='inbox' AND split_part(_path,'/',2)=c.id::text AND split_part(_path,'/',3)=m.sender_id::text AND auth.uid() IN (c.participant_a,c.participant_b) AND NOT EXISTS (SELECT 1 FROM public.reels_blocks b WHERE (b.blocker_id=c.participant_a AND b.blocked_id=c.participant_b) OR (b.blocker_id=c.participant_b AND b.blocked_id=c.participant_a)))
); $$;
REVOKE ALL ON FUNCTION public.can_read_social_media(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_read_social_media(text) TO authenticated, service_role;

DROP POLICY "View published Reels according to visibility" ON public.reels_videos;
CREATE POLICY "View published Reels according to visibility" ON public.reels_videos FOR SELECT TO authenticated USING (
 user_id=auth.uid() OR (status='published' AND NOT EXISTS (SELECT 1 FROM public.reels_blocks b WHERE b.blocker_id=reels_videos.user_id AND b.blocked_id=auth.uid()) AND (privacy='public' OR (privacy='followers' AND EXISTS (SELECT 1 FROM public.reels_followers f WHERE f.follower_id=auth.uid() AND f.followed_id=reels_videos.user_id))))
);
DROP POLICY "View active stories by visibility" ON public.reels_stories;
CREATE POLICY "View active stories by visibility" ON public.reels_stories FOR SELECT TO authenticated USING (
 user_id=auth.uid() OR (expires_at>now() AND NOT EXISTS (SELECT 1 FROM public.reels_blocks b WHERE b.blocker_id=reels_stories.user_id AND b.blocked_id=auth.uid()) AND (privacy='public' OR (privacy='followers' AND EXISTS (SELECT 1 FROM public.reels_followers f WHERE f.follower_id=auth.uid() AND f.followed_id=reels_stories.user_id))))
);