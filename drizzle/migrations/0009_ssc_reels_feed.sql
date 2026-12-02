CREATE TABLE public.reels_followers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id uuid NOT NULL,
  followed_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT reels_followers_distinct CHECK (follower_id <> followed_id),
  CONSTRAINT reels_followers_pair_unique UNIQUE (follower_id, followed_id)
);
GRANT SELECT, INSERT, DELETE ON public.reels_followers TO authenticated;
GRANT ALL ON public.reels_followers TO service_role;
ALTER TABLE public.reels_followers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view follow counts" ON public.reels_followers FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users follow as themselves" ON public.reels_followers FOR INSERT TO authenticated WITH CHECK (follower_id = auth.uid());
CREATE POLICY "Users unfollow as themselves" ON public.reels_followers FOR DELETE TO authenticated USING (follower_id = auth.uid());

CREATE TABLE public.reels_videos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  storage_path text NOT NULL UNIQUE,
  caption text NOT NULL DEFAULT '' CHECK (char_length(caption) <= 2200),
  hashtags text[] NOT NULL DEFAULT '{}',
  privacy text NOT NULL DEFAULT 'public' CHECK (privacy IN ('public', 'followers', 'private')),
  status text NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'hidden')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.reels_videos TO authenticated;
GRANT UPDATE (caption, hashtags, privacy) ON public.reels_videos TO authenticated;
GRANT ALL ON public.reels_videos TO service_role;
ALTER TABLE public.reels_videos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "View published Reels according to visibility" ON public.reels_videos FOR SELECT TO authenticated USING (
  user_id = auth.uid() OR (status = 'published' AND (
    privacy = 'public' OR (privacy = 'followers' AND EXISTS (
      SELECT 1 FROM public.reels_followers f WHERE f.follower_id = auth.uid() AND f.followed_id = reels_videos.user_id
    ))
  ))
);
CREATE POLICY "Users publish their own Reels" ON public.reels_videos FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users edit their own Reels" ON public.reels_videos FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users delete their own Reels" ON public.reels_videos FOR DELETE TO authenticated USING (user_id = auth.uid());