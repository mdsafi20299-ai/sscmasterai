CREATE OR REPLACE FUNCTION public.bootstrap_allowlisted_super_admin(_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  target_email text;
  target_confirmed_at timestamptz;
BEGIN
  SELECT lower(u.email), u.email_confirmed_at
    INTO target_email, target_confirmed_at
    FROM auth.users AS u
    WHERE u.id = _user_id;

  IF NOT FOUND OR target_email IS NULL OR target_confirmed_at IS NULL THEN
    RETURN false;
  END IF;

  IF EXISTS (
    SELECT 1
      FROM public.user_roles
      WHERE user_id = _user_id
        AND role = 'super_admin'::public.app_role
  ) THEN
    RETURN true;
  END IF;

  IF NOT EXISTS (
    SELECT 1
      FROM public.super_admin_email_allowlist
      WHERE email = target_email
  ) THEN
    RETURN false;
  END IF;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (_user_id, 'super_admin'::public.app_role)
  ON CONFLICT (user_id, role) DO NOTHING;

  IF FOUND THEN
    INSERT INTO public.admin_audit_logs (
      actor_user_id,
      target_user_id,
      action,
      resource_type,
      resource_id,
      reason,
      details
    ) VALUES (
      _user_id,
      _user_id,
      'admin.super_admin_bootstrap_granted',
      'user_role',
      _user_id::text,
      'Confirmed email matched the server-side allowlist',
      jsonb_build_object('role', 'super_admin', 'source', 'admin-bootstrap')
    );
  END IF;

  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.bootstrap_allowlisted_super_admin(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.bootstrap_allowlisted_super_admin(uuid) TO service_role;