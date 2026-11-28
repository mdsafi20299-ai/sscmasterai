CREATE POLICY "Users read own Skill graphics assets"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'skill-graphics-assets'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
);

CREATE POLICY "Users upload own Skill graphics assets"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'skill-graphics-assets'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
);

CREATE POLICY "Users update own Skill graphics assets"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'skill-graphics-assets'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
)
WITH CHECK (
  bucket_id = 'skill-graphics-assets'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
);

CREATE POLICY "Users delete own Skill graphics assets"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'skill-graphics-assets'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
);