DROP POLICY IF EXISTS "Signed-in users browse album listings" ON public.music_albums;
CREATE POLICY "Signed-in users browse albums used by active songs"
ON public.music_albums
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.music_songs s
    WHERE s.album_id = music_albums.id
      AND s.is_active = true
  )
);

DROP POLICY IF EXISTS "Signed-in users browse singers" ON public.music_singers;
CREATE POLICY "Signed-in users browse singers with active songs"
ON public.music_singers
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.music_songs s
    WHERE s.singer_id = music_singers.id
      AND s.is_active = true
  )
);

DROP POLICY IF EXISTS "Users can view follow counts" ON public.reels_followers;
CREATE POLICY "Users view their own follower relationships"
ON public.reels_followers
FOR SELECT TO authenticated
USING (
  follower_id = auth.uid()
  OR followed_id = auth.uid()
);