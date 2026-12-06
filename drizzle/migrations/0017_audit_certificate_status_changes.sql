CREATE OR REPLACE FUNCTION public.admin_set_certificate_status(_certificate_id uuid, _status text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _owner uuid;
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'not_authorized'; END IF;
  IF _status NOT IN ('valid','revoked') THEN RAISE EXCEPTION 'invalid_status'; END IF;
  UPDATE public.student_certificates SET status = _status WHERE id = _certificate_id RETURNING user_id INTO _owner;
  IF _owner IS NULL THEN RAISE EXCEPTION 'not_found'; END IF;
  INSERT INTO public.admin_audit_logs (action, actor_user_id, resource_type, resource_id, target_user_id, details)
  VALUES ('certificate_status_changed', auth.uid(), 'student_certificate', _certificate_id::text, _owner, jsonb_build_object('status', _status));
END $$;
REVOKE EXECUTE ON FUNCTION public.admin_set_certificate_status(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_certificate_status(uuid, text) TO authenticated, service_role;