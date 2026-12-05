CREATE TABLE public.ai_image_requests (
 id uuid PRIMARY KEY,
 user_id uuid NOT NULL,
 prompt text NOT NULL CHECK (char_length(prompt) BETWEEN 1 AND 2000),
 status text NOT NULL DEFAULT 'generating' CHECK (status IN ('generating','generated','saved','failed','unknown')),
 image_hash text,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.ai_image_requests TO authenticated;
GRANT ALL ON public.ai_image_requests TO service_role;
ALTER TABLE public.ai_image_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read image requests" ON public.ai_image_requests FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE TABLE public.ai_generated_images (
 id uuid PRIMARY KEY REFERENCES public.ai_image_requests(id),
 user_id uuid NOT NULL,
 prompt text NOT NULL CHECK (char_length(prompt) BETWEEN 1 AND 2000),
 storage_path text NOT NULL UNIQUE,
 created_at timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT generated_image_owner_path CHECK (storage_path = user_id::text || '/' || id::text || '.png')
);
GRANT SELECT ON public.ai_generated_images TO authenticated;
GRANT ALL ON public.ai_generated_images TO service_role;
ALTER TABLE public.ai_generated_images ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read generated images" ON public.ai_generated_images FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE INDEX ai_generated_images_owner_date ON public.ai_generated_images(user_id, created_at DESC);
CREATE POLICY "Owners read private generated files" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'ai-generated-images' AND (storage.foldername(name))[1] = auth.uid()::text AND EXISTS (SELECT 1 FROM public.ai_generated_images i WHERE i.storage_path = name AND i.user_id = auth.uid()));