DROP POLICY IF EXISTS "Users can view public Reels likes" ON public.reels_likes;

CREATE POLICY "Users can view likes on published Reels"
ON public.reels_likes
FOR SELECT TO authenticated
USING (
  public.reels_likes.user_id = auth.uid()
  OR EXISTS (
    SELECT 1 FROM public.reels_videos v
    WHERE v.id = public.reels_likes.video_id
      AND v.status = 'published'
  )
);