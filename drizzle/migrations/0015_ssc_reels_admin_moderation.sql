GRANT UPDATE (status) ON public.reels_reports TO authenticated;
GRANT UPDATE (status) ON public.reels_videos TO authenticated;
CREATE POLICY "Super Admins review all Reels reports" ON public.reels_reports FOR SELECT TO authenticated USING (public.is_super_admin());
CREATE POLICY "Super Admins update report status" ON public.reels_reports FOR UPDATE TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());
CREATE POLICY "Super Admins moderate video visibility" ON public.reels_videos FOR UPDATE TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());