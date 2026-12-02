CREATE TABLE public.reels_story_views (
  story_id uuid NOT NULL REFERENCES public.reels_stories(id) ON DELETE CASCADE,
  viewer_id uuid NOT NULL,
  viewed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (story_id, viewer_id)
);
GRANT SELECT, INSERT ON public.reels_story_views TO authenticated;
GRANT ALL ON public.reels_story_views TO service_role;
ALTER TABLE public.reels_story_views ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Story owners and viewers see permitted view records" ON public.reels_story_views FOR SELECT TO authenticated USING (
  viewer_id = auth.uid() OR EXISTS (SELECT 1 FROM public.reels_stories s WHERE s.id = story_id AND s.user_id = auth.uid())
);
CREATE POLICY "Users record their own story views" ON public.reels_story_views FOR INSERT TO authenticated WITH CHECK (
  viewer_id = auth.uid() AND EXISTS (SELECT 1 FROM public.reels_stories s WHERE s.id = story_id)
);

CREATE TABLE public.reels_story_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  story_id uuid NOT NULL REFERENCES public.reels_stories(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  reaction text NOT NULL CHECK (reaction IN ('❤️', '🔥', '👏', '😂')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT reels_story_reaction_unique UNIQUE (story_id, user_id)
);
GRANT SELECT, INSERT, DELETE ON public.reels_story_reactions TO authenticated;
GRANT ALL ON public.reels_story_reactions TO service_role;
ALTER TABLE public.reels_story_reactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Story owners and reactors view reactions" ON public.reels_story_reactions FOR SELECT TO authenticated USING (
  user_id = auth.uid() OR EXISTS (SELECT 1 FROM public.reels_stories s WHERE s.id = story_id AND s.user_id = auth.uid())
);
CREATE POLICY "Users react to visible stories as themselves" ON public.reels_story_reactions FOR INSERT TO authenticated WITH CHECK (
  user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.reels_stories s WHERE s.id = story_id)
);
CREATE POLICY "Users remove their story reactions" ON public.reels_story_reactions FOR DELETE TO authenticated USING (user_id = auth.uid());