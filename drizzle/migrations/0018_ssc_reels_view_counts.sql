ALTER TABLE public.reels_videos ADD COLUMN view_count integer NOT NULL DEFAULT 0;

CREATE TABLE public.reels_video_views (
  video_id uuid NOT NULL REFERENCES public.reels_videos(id) ON DELETE CASCADE,
  viewer_id uuid NOT NULL,
  viewed_on date NOT NULL DEFAULT current_date,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (video_id, viewer_id, viewed_on)
);
GRANT SELECT, INSERT ON public.reels_video_views TO authenticated;
GRANT ALL ON public.reels_video_views TO service_role;
ALTER TABLE public.reels_video_views ENABLE ROW LEVEL SECURITY;
CREATE POLICY "View counts are visible with their Reel" ON public.reels_video_views FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.reels_videos v WHERE v.id = video_id)
);
CREATE POLICY "Viewers record their own accessible Reel views" ON public.reels_video_views FOR INSERT TO authenticated WITH CHECK (
  viewer_id = auth.uid() AND EXISTS (SELECT 1 FROM public.reels_videos v WHERE v.id = video_id)
);

CREATE OR REPLACE FUNCTION public.increment_reels_video_view()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.reels_videos SET view_count = view_count + 1 WHERE id = NEW.video_id;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.increment_reels_video_view() FROM PUBLIC;
CREATE TRIGGER count_reels_video_view AFTER INSERT ON public.reels_video_views FOR EACH ROW EXECUTE FUNCTION public.increment_reels_video_view();