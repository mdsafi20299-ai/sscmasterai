CREATE SEQUENCE IF NOT EXISTS public.public_student_id_seq;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS public_student_id text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS ranking_details_public boolean NOT NULL DEFAULT false;

UPDATE public.profiles
SET public_student_id = 'SSC-' || COALESCE(NULLIF(regexp_replace(COALESCE(ssc_batch, ''), '[^A-Za-z0-9]', '', 'g'), ''), 'STUDENT') || '-' || lpad(nextval('public.public_student_id_seq')::text, GREATEST(6, length(nextval('public.public_student_id_seq')::text)), '0')
WHERE public_student_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS profiles_public_student_id_uidx ON public.profiles(public_student_id);
CREATE INDEX IF NOT EXISTS profiles_ranking_batch_idx ON public.profiles(ranking_public, ssc_batch);

CREATE OR REPLACE FUNCTION public.assign_public_student_id()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_sequence bigint;
  v_batch text;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.public_student_id := OLD.public_student_id;
    RETURN NEW;
  END IF;
  v_sequence := nextval('public.public_student_id_seq');
  v_batch := COALESCE(NULLIF(regexp_replace(COALESCE(NEW.ssc_batch, ''), '[^A-Za-z0-9]', '', 'g'), ''), 'STUDENT');
  NEW.public_student_id := 'SSC-' || v_batch || '-' || lpad(v_sequence::text, GREATEST(6, length(v_sequence::text)), '0');
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_assign_public_student_id
BEFORE INSERT OR UPDATE OF public_student_id ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.assign_public_student_id();

CREATE OR REPLACE FUNCTION public.get_student_ranking_filtered(
  _period text DEFAULT 'all',
  _category text DEFAULT 'overall',
  _scope text DEFAULT 'national',
  _division text DEFAULT NULL,
  _district text DEFAULT NULL,
  _batch text DEFAULT NULL,
  _limit integer DEFAULT 25,
  _offset integer DEFAULT 0
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_period text := COALESCE(_period, 'all');
  v_category text := COALESCE(_category, 'overall');
  v_scope text := COALESCE(_scope, 'national');
  v_result jsonb;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'login_required'; END IF;
  IF v_period NOT IN ('week','month','all') OR v_category NOT IN ('overall','learning','practice','project','achievement') OR v_scope NOT IN ('national','division','district') THEN RAISE EXCEPTION 'invalid_ranking_filter'; END IF;
  IF _batch IS NOT NULL AND _batch !~ '^[0-9]{4}$' THEN RAISE EXCEPTION 'invalid_batch_filter'; END IF;
  IF _limit IS NULL OR _limit < 1 OR _limit > 100 OR _offset IS NULL OR _offset < 0 OR _offset > 100000 THEN RAISE EXCEPTION 'invalid_pagination'; END IF;
  IF v_scope IN ('division','district') AND _division IS NULL THEN RAISE EXCEPTION 'division_required'; END IF;
  IF v_scope='district' AND _district IS NULL THEN RAISE EXCEPTION 'district_required'; END IF;

  WITH totals AS (
    SELECT e.user_id,
      GREATEST(0,SUM(e.points))::integer AS xp,
      COUNT(*) FILTER (WHERE e.points > 0)::integer AS activity_count,
      MIN(e.created_at) FILTER (WHERE e.points > 0) AS first_activity
    FROM public.student_xp_events e
    WHERE (v_period='all' OR (v_period='week' AND e.created_at >= now()-interval '7 days') OR (v_period='month' AND e.created_at >= now()-interval '30 days'))
      AND (v_category='overall' OR e.category=v_category)
    GROUP BY e.user_id
  ), ranked AS (
    SELECT ROW_NUMBER() OVER (ORDER BY COALESCE(t.xp,0) DESC,COALESCE(t.activity_count,0) DESC,t.first_activity ASC NULLS LAST,lower(p.public_nickname) ASC)::integer AS rank,
      p.user_id,p.public_nickname,p.division,p.district,p.ssc_batch,p.public_student_id,p.avatar_url,p.ranking_details_public,
      COALESCE(t.xp,0)::integer AS xp,COALESCE(t.activity_count,0)::integer AS activity_count,COALESCE(w.balance,0)::integer AS coin_balance
    FROM public.profiles p
    LEFT JOIN totals t ON t.user_id=p.user_id
    LEFT JOIN public.coin_wallets w ON w.user_id=p.user_id
    WHERE p.ranking_public AND char_length(btrim(COALESCE(p.public_nickname,''))) BETWEEN 2 AND 40 AND COALESCE(t.xp,0)>0
      AND (v_scope='national' OR p.division=_division)
      AND (v_scope<>'district' OR p.district=_district)
      AND (_batch IS NULL OR p.ssc_batch=_batch)
  )
  SELECT jsonb_build_object(
    'entries',COALESCE((SELECT jsonb_agg(jsonb_build_object(
      'rank',r.rank,'name',r.public_nickname,'division',r.division,'district',r.district,
      'batch',CASE WHEN r.ranking_details_public THEN r.ssc_batch ELSE NULL END,
      'student_id',CASE WHEN r.ranking_details_public THEN r.public_student_id ELSE NULL END,
      'avatar_url',CASE WHEN r.ranking_details_public THEN r.avatar_url ELSE NULL END,
      'details_public',r.ranking_details_public,
      'xp',r.xp,'verified_activities',r.activity_count,'coin_balance',r.coin_balance,'is_me',r.user_id=v_user
    ) ORDER BY r.rank) FROM ranked r WHERE r.rank>_offset AND r.rank<=_offset+_limit),'[]'::jsonb),
    'my_rank',(SELECT r.rank FROM ranked r WHERE r.user_id=v_user),
    'my_xp',COALESCE((SELECT r.xp FROM ranked r WHERE r.user_id=v_user),0),
    'my_student_id',(SELECT CASE WHEN r.ranking_details_public THEN r.public_student_id ELSE NULL END FROM ranked r WHERE r.user_id=v_user),
    'total_count',(SELECT count(*) FROM ranked)
  ) INTO v_result;
  RETURN v_result;
END;
$$;
REVOKE ALL ON FUNCTION public.get_student_ranking_filtered(text,text,text,text,text,text,integer,integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_student_ranking_filtered(text,text,text,text,text,text,integer,integer) TO authenticated;