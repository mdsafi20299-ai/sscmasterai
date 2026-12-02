CREATE OR REPLACE FUNCTION public.admin_delete_skill_catalog(_skill_id text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_admin uuid := auth.uid();
  v_id text := lower(btrim(COALESCE(_skill_id, '')));
  v_name text;
BEGIN
  IF v_admin IS NULL OR NOT public.is_super_admin() THEN RAISE EXCEPTION 'Super Admin access required'; END IF;
  UPDATE public.skill_catalog
  SET published = false, updated_at = now()
  WHERE skill_id = v_id
  RETURNING name INTO v_name;
  IF v_name IS NULL THEN RAISE EXCEPTION 'skill_not_found'; END IF;
  INSERT INTO public.admin_audit_logs (actor_user_id,action,resource_type,resource_id,reason,details)
    VALUES (v_admin,'skill_catalog.unpublish','skill_catalog',v_id,'Super Admin unpublished a Skill catalog entry',jsonb_build_object('name',v_name));
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_delete_skill_catalog(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_delete_skill_catalog(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_unpublished_skill_catalog_ids()
RETURNS text[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT COALESCE(array_agg(skill_id ORDER BY skill_id), ARRAY[]::text[])
  FROM public.skill_catalog
  WHERE published IS FALSE;
$$;
REVOKE ALL ON FUNCTION public.get_unpublished_skill_catalog_ids() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_unpublished_skill_catalog_ids() TO anon, authenticated;