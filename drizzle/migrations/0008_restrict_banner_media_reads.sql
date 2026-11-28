DROP POLICY IF EXISTS "Anyone can read banner media for signed links" ON storage.objects;
CREATE POLICY "Super Admins read banner media for signed links" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'app-banners-public' AND (storage.foldername(name))[1] = 'public' AND public.is_super_admin());