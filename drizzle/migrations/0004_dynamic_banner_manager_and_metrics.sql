CREATE TABLE public.app_banners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  image_path text,
  video_path text,
  cta_text text,
  target_url text,
  starts_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT false,
  impressions bigint NOT NULL DEFAULT 0,
  clicks bigint NOT NULL DEFAULT 0,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT app_banners_title_check CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
  CONSTRAINT app_banners_description_check CHECK (char_length(description) <= 500),
  CONSTRAINT app_banners_cta_check CHECK (cta_text IS NULL OR char_length(cta_text) <= 40),
  CONSTRAINT app_banners_display_order_check CHECK (display_order BETWEEN 0 AND 10000),
  CONSTRAINT app_banners_media_check CHECK ((image_path IS NOT NULL) <> (video_path IS NOT NULL)),
  CONSTRAINT app_banners_target_url_check CHECK (target_url IS NULL OR target_url ~* '^https?://')
);
GRANT SELECT ON public.app_banners TO anon, authenticated;
GRANT ALL ON public.app_banners TO service_role;
ALTER TABLE public.app_banners ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read active scheduled banners" ON public.app_banners FOR SELECT TO anon, authenticated
  USING (public.is_super_admin() OR (is_active AND starts_at <= now() AND (expires_at IS NULL OR expires_at > now())));

CREATE TABLE public.app_banner_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  banner_id uuid NOT NULL REFERENCES public.app_banners(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  event_type text NOT NULL,
  event_date date NOT NULL DEFAULT ((now() AT TIME ZONE 'Asia/Dhaka')::date),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT app_banner_events_type_check CHECK (event_type IN ('impression', 'click')),
  CONSTRAINT app_banner_events_unique_user_day UNIQUE (banner_id, user_id, event_type, event_date)
);
GRANT SELECT ON public.app_banner_events TO authenticated;
GRANT ALL ON public.app_banner_events TO service_role;
ALTER TABLE public.app_banner_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Super Admins read banner analytics events" ON public.app_banner_events FOR SELECT TO authenticated USING (public.is_super_admin());

CREATE INDEX app_banners_schedule_idx ON public.app_banners (is_active, starts_at, expires_at, display_order);
CREATE INDEX app_banner_events_banner_day_idx ON public.app_banner_events (banner_id, event_date DESC);

CREATE POLICY "Anyone can read banner media for signed links" ON storage.objects FOR SELECT TO public
  USING (bucket_id = 'app-banners-public' AND (storage.foldername(name))[1] = 'public');
CREATE POLICY "Super Admins upload banner media" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'app-banners-public' AND (storage.foldername(name))[1] = 'public' AND public.is_super_admin());
CREATE POLICY "Super Admins update banner media" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'app-banners-public' AND (storage.foldername(name))[1] = 'public' AND public.is_super_admin())
  WITH CHECK (bucket_id = 'app-banners-public' AND (storage.foldername(name))[1] = 'public' AND public.is_super_admin());
CREATE POLICY "Super Admins delete banner media" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'app-banners-public' AND (storage.foldername(name))[1] = 'public' AND public.is_super_admin());

CREATE OR REPLACE FUNCTION public.admin_upsert_banner(
  _id uuid,
  _title text,
  _description text,
  _image_path text,
  _video_path text,
  _cta_text text,
  _target_url text,
  _starts_at timestamptz,
  _expires_at timestamptz,
  _display_order integer,
  _is_active boolean
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_admin_id uuid := auth.uid();
  v_id uuid := COALESCE(_id, gen_random_uuid());
  v_title text := btrim(COALESCE(_title, ''));
  v_exists boolean;
BEGIN
  IF v_admin_id IS NULL OR NOT public.is_super_admin() THEN RAISE EXCEPTION 'Super Admin access required'; END IF;
  IF char_length(v_title) < 1 OR char_length(v_title) > 120 OR char_length(COALESCE(_description, '')) > 500 OR char_length(COALESCE(_cta_text, '')) > 40 THEN RAISE EXCEPTION 'invalid_banner_text'; END IF;
  IF ((_image_path IS NOT NULL)::integer + (_video_path IS NOT NULL)::integer) <> 1 THEN RAISE EXCEPTION 'exactly_one_media_path_required'; END IF;
  IF (_image_path IS NOT NULL AND (_image_path !~ '^public/[A-Za-z0-9._-]+$')) OR (_video_path IS NOT NULL AND (_video_path !~ '^public/[A-Za-z0-9._-]+$')) THEN RAISE EXCEPTION 'invalid_banner_media_path'; END IF;
  IF _target_url IS NOT NULL AND _target_url !~* '^https?://' THEN RAISE EXCEPTION 'invalid_banner_target_url'; END IF;
  IF _starts_at IS NULL OR (_expires_at IS NOT NULL AND _expires_at <= _starts_at) THEN RAISE EXCEPTION 'invalid_banner_schedule'; END IF;
  IF _display_order IS NULL OR _display_order < 0 OR _display_order > 10000 OR _is_active IS NULL THEN RAISE EXCEPTION 'invalid_banner_settings'; END IF;

  SELECT EXISTS (SELECT 1 FROM public.app_banners WHERE id = v_id) INTO v_exists;
  IF _id IS NOT NULL AND NOT v_exists THEN RAISE EXCEPTION 'banner_not_found'; END IF;
  INSERT INTO public.app_banners (id, title, description, image_path, video_path, cta_text, target_url, starts_at, expires_at, display_order, is_active, created_by, updated_at)
    VALUES (v_id, v_title, COALESCE(_description, ''), _image_path, _video_path, NULLIF(btrim(COALESCE(_cta_text, '')), ''), _target_url, _starts_at, _expires_at, _display_order, _is_active, v_admin_id, now())
    ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description, image_path = EXCLUDED.image_path,
      video_path = EXCLUDED.video_path, cta_text = EXCLUDED.cta_text, target_url = EXCLUDED.target_url, starts_at = EXCLUDED.starts_at,
      expires_at = EXCLUDED.expires_at, display_order = EXCLUDED.display_order, is_active = EXCLUDED.is_active, updated_at = now();
  INSERT INTO public.admin_audit_logs (actor_user_id, action, resource_type, resource_id, reason, details)
    VALUES (v_admin_id, CASE WHEN v_exists THEN 'banner.update' ELSE 'banner.create' END, 'banner', v_id::text, 'Admin saved banner campaign',
      jsonb_build_object('title', v_title, 'is_active', _is_active, 'display_order', _display_order));
  RETURN v_id;
END;
$function$;
REVOKE ALL ON FUNCTION public.admin_upsert_banner(uuid,text,text,text,text,text,text,timestamptz,timestamptz,integer,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_upsert_banner(uuid,text,text,text,text,text,text,timestamptz,timestamptz,integer,boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_delete_banner(_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_admin_id uuid := auth.uid();
  v_title text;
BEGIN
  IF v_admin_id IS NULL OR NOT public.is_super_admin() THEN RAISE EXCEPTION 'Super Admin access required'; END IF;
  SELECT title INTO v_title FROM public.app_banners WHERE id = _id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'banner_not_found'; END IF;
  INSERT INTO public.admin_audit_logs (actor_user_id, action, resource_type, resource_id, reason, details)
    VALUES (v_admin_id, 'banner.delete', 'banner', _id::text, 'Admin deleted banner campaign', jsonb_build_object('title', v_title));
  DELETE FROM public.app_banners WHERE id = _id;
  RETURN true;
END;
$function$;
REVOKE ALL ON FUNCTION public.admin_delete_banner(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_delete_banner(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.record_app_banner_event(_banner_id uuid, _event_type text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_event_id uuid;
BEGIN
  IF v_user_id IS NULL THEN RETURN false; END IF;
  IF _event_type NOT IN ('impression', 'click') THEN RAISE EXCEPTION 'invalid_banner_event'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.app_banners WHERE id = _banner_id AND is_active AND starts_at <= now() AND (expires_at IS NULL OR expires_at > now())) THEN RETURN false; END IF;
  INSERT INTO public.app_banner_events (banner_id, user_id, event_type)
    VALUES (_banner_id, v_user_id, _event_type)
    ON CONFLICT (banner_id, user_id, event_type, event_date) DO NOTHING RETURNING id INTO v_event_id;
  IF v_event_id IS NULL THEN RETURN false; END IF;
  IF _event_type = 'impression' THEN
    UPDATE public.app_banners SET impressions = impressions + 1 WHERE id = _banner_id;
  ELSE
    UPDATE public.app_banners SET clicks = clicks + 1 WHERE id = _banner_id;
  END IF;
  RETURN true;
END;
$function$;
REVOKE ALL ON FUNCTION public.record_app_banner_event(uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_app_banner_event(uuid,text) TO authenticated;