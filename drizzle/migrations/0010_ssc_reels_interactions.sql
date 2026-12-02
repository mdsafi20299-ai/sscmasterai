CREATE TABLE public.reels_likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id uuid NOT NULL REFERENCES public.reels_videos(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT reels_likes_unique UNIQUE (video_id, user_id)
);
GRANT SELECT, INSERT, DELETE ON public.reels_likes TO authenticated;
GRANT ALL ON public.reels_likes TO service_role;
ALTER TABLE public.reels_likes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view public Reels likes" ON public.reels_likes FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users like as themselves" ON public.reels_likes FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users remove their own likes" ON public.reels_likes FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE TABLE public.reels_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id uuid NOT NULL REFERENCES public.reels_videos(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 1200),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.reels_comments TO authenticated;
GRANT ALL ON public.reels_comments TO service_role;
ALTER TABLE public.reels_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Comments follow Reels visibility" ON public.reels_comments FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.reels_videos v WHERE v.id = reels_comments.video_id)
);
CREATE POLICY "Users comment as themselves on visible Reels" ON public.reels_comments FOR INSERT TO authenticated WITH CHECK (
  user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.reels_videos v WHERE v.id = reels_comments.video_id)
);
CREATE POLICY "Users delete their own comments" ON public.reels_comments FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE TABLE public.reels_saved_videos (
  user_id uuid NOT NULL,
  video_id uuid NOT NULL REFERENCES public.reels_videos(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, video_id)
);
GRANT SELECT, INSERT, DELETE ON public.reels_saved_videos TO authenticated;
GRANT ALL ON public.reels_saved_videos TO service_role;
ALTER TABLE public.reels_saved_videos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view their saved Reels" ON public.reels_saved_videos FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users save visible Reels" ON public.reels_saved_videos FOR INSERT TO authenticated WITH CHECK (
  user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.reels_videos v WHERE v.id = reels_saved_videos.video_id)
);
CREATE POLICY "Users unsave their Reels" ON public.reels_saved_videos FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE TABLE public.reels_stories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  storage_path text NOT NULL UNIQUE,
  media_type text NOT NULL CHECK (media_type IN ('image', 'video')),
  privacy text NOT NULL DEFAULT 'public' CHECK (privacy IN ('public', 'followers')),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '24 hours'),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.reels_stories TO authenticated;
GRANT ALL ON public.reels_stories TO service_role;
ALTER TABLE public.reels_stories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "View active stories by visibility" ON public.reels_stories FOR SELECT TO authenticated USING (
  expires_at > now() AND (
    user_id = auth.uid() OR privacy = 'public' OR (privacy = 'followers' AND EXISTS (
      SELECT 1 FROM public.reels_followers f WHERE f.follower_id = auth.uid() AND f.followed_id = reels_stories.user_id
    ))
  )
);
CREATE POLICY "Users create their own 24 hour stories" ON public.reels_stories FOR INSERT TO authenticated WITH CHECK (
  user_id = auth.uid() AND expires_at > now() AND expires_at <= now() + interval '24 hours 5 minutes'
);
CREATE POLICY "Users delete their own stories" ON public.reels_stories FOR DELETE TO authenticated USING (user_id = auth.uid());

CREATE INDEX reels_likes_video_idx ON public.reels_likes (video_id);
CREATE INDEX reels_comments_video_idx ON public.reels_comments (video_id, created_at);
CREATE INDEX reels_stories_expires_idx ON public.reels_stories (expires_at);