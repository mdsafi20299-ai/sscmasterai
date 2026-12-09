CREATE TABLE public.credit_coin_price_change_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  credits integer NOT NULL CHECK (credits > 0),
  old_coins integer NOT NULL CHECK (old_coins BETWEEN 1 AND 100000),
  proposed_coins integer NOT NULL CHECK (proposed_coins BETWEEN 1 AND 100000 AND proposed_coins < old_coins),
  requested_by uuid NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'stale')),
  requested_at timestamptz NOT NULL DEFAULT now(),
  reviewed_by uuid,
  reviewed_at timestamptz,
  CONSTRAINT credit_coin_price_review_is_independent CHECK (
    status NOT IN ('approved', 'rejected') OR
    (reviewed_by IS NOT NULL AND reviewed_by <> requested_by AND reviewed_at IS NOT NULL)
  )
);
GRANT SELECT ON public.credit_coin_price_change_requests TO authenticated;
GRANT ALL ON public.credit_coin_price_change_requests TO service_role;
ALTER TABLE public.credit_coin_price_change_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Super Admins read credit price change requests"
  ON public.credit_coin_price_change_requests
  FOR SELECT TO authenticated
  USING (public.is_super_admin());
CREATE UNIQUE INDEX credit_coin_price_one_pending_per_package
  ON public.credit_coin_price_change_requests (credits)
  WHERE status = 'pending';

CREATE OR REPLACE FUNCTION public.admin_set_credit_coin_price(_credits integer, _coins integer)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  old_coins integer;
  pending_id uuid;
  new_request_id uuid;
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'super_admin_required'; END IF;
  IF _coins IS NULL OR _coins < 1 OR _coins > 100000 THEN RAISE EXCEPTION 'invalid_coin_price'; END IF;
  SELECT coins INTO old_coins FROM public.credit_coin_package_prices WHERE credits = _credits FOR UPDATE;
  IF old_coins IS NULL THEN RAISE EXCEPTION 'invalid_credit_package'; END IF;
  IF _coins = old_coins THEN
    RETURN jsonb_build_object('status', 'unchanged', 'credits', _credits, 'coins', old_coins);
  END IF;

  IF _coins < old_coins THEN
    SELECT id INTO pending_id
      FROM public.credit_coin_price_change_requests
      WHERE credits = _credits AND status = 'pending'
      FOR UPDATE;
    IF pending_id IS NOT NULL THEN
      RETURN jsonb_build_object('status', 'pending_approval', 'request_id', pending_id, 'credits', _credits);
    END IF;
    INSERT INTO public.credit_coin_price_change_requests (credits, old_coins, proposed_coins, requested_by)
      VALUES (_credits, old_coins, _coins, auth.uid())
      RETURNING id INTO new_request_id;
    INSERT INTO public.admin_audit_logs (actor_user_id, action, resource_type, resource_id, details)
      VALUES (auth.uid(), 'credit_coin_price_decrease_requested', 'credit_package', _credits::text,
        jsonb_build_object('old_coins', old_coins, 'proposed_coins', _coins, 'request_id', new_request_id));
    RETURN jsonb_build_object('status', 'pending_approval', 'request_id', new_request_id, 'credits', _credits, 'coins', _coins);
  END IF;

  UPDATE public.credit_coin_price_change_requests
    SET status = 'stale', reviewed_by = auth.uid(), reviewed_at = now()
    WHERE credits = _credits AND status = 'pending';
  UPDATE public.credit_coin_package_prices
    SET coins = _coins, updated_at = now(), updated_by = auth.uid()
    WHERE credits = _credits;
  INSERT INTO public.admin_audit_logs (actor_user_id, action, resource_type, resource_id, details)
    VALUES (auth.uid(), 'credit_coin_price_updated', 'credit_package', _credits::text,
      jsonb_build_object('old_coins', old_coins, 'new_coins', _coins));
  RETURN jsonb_build_object('status', 'updated', 'credits', _credits, 'coins', _coins);
END;
$function$;
REVOKE ALL ON FUNCTION public.admin_set_credit_coin_price(integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_credit_coin_price(integer, integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_review_credit_coin_price_change(_request_id uuid, _decision text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  request_row public.credit_coin_price_change_requests%ROWTYPE;
  current_coins integer;
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'super_admin_required'; END IF;
  IF _decision NOT IN ('approve', 'reject') THEN RAISE EXCEPTION 'invalid_price_change_decision'; END IF;
  SELECT * INTO request_row FROM public.credit_coin_price_change_requests WHERE id = _request_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'price_change_request_not_found'; END IF;
  IF request_row.status <> 'pending' THEN
    RETURN jsonb_build_object('status', request_row.status, 'request_id', _request_id);
  END IF;
  IF request_row.requested_by = auth.uid() THEN RAISE EXCEPTION 'requester_cannot_review_own_price_change'; END IF;

  SELECT coins INTO current_coins FROM public.credit_coin_package_prices WHERE credits = request_row.credits FOR UPDATE;
  IF current_coins IS DISTINCT FROM request_row.old_coins THEN
    UPDATE public.credit_coin_price_change_requests
      SET status = 'stale', reviewed_by = auth.uid(), reviewed_at = now()
      WHERE id = _request_id;
    INSERT INTO public.admin_audit_logs (actor_user_id, action, resource_type, resource_id, details)
      VALUES (auth.uid(), 'credit_coin_price_decrease_stale', 'credit_package', request_row.credits::text,
        jsonb_build_object('request_id', _request_id, 'expected_coins', request_row.old_coins, 'current_coins', current_coins));
    RETURN jsonb_build_object('status', 'stale', 'request_id', _request_id);
  END IF;

  IF _decision = 'reject' THEN
    UPDATE public.credit_coin_price_change_requests
      SET status = 'rejected', reviewed_by = auth.uid(), reviewed_at = now()
      WHERE id = _request_id;
    INSERT INTO public.admin_audit_logs (actor_user_id, action, resource_type, resource_id, details)
      VALUES (auth.uid(), 'credit_coin_price_decrease_rejected', 'credit_package', request_row.credits::text,
        jsonb_build_object('request_id', _request_id, 'proposed_coins', request_row.proposed_coins));
    RETURN jsonb_build_object('status', 'rejected', 'request_id', _request_id);
  END IF;

  UPDATE public.credit_coin_package_prices
    SET coins = request_row.proposed_coins, updated_at = now(), updated_by = auth.uid()
    WHERE credits = request_row.credits;
  UPDATE public.credit_coin_price_change_requests
    SET status = 'approved', reviewed_by = auth.uid(), reviewed_at = now()
    WHERE id = _request_id;
  INSERT INTO public.admin_audit_logs (actor_user_id, action, resource_type, resource_id, details)
    VALUES (auth.uid(), 'credit_coin_price_decrease_approved', 'credit_package', request_row.credits::text,
      jsonb_build_object('request_id', _request_id, 'old_coins', request_row.old_coins, 'new_coins', request_row.proposed_coins, 'requested_by', request_row.requested_by));
  RETURN jsonb_build_object('status', 'approved', 'request_id', _request_id, 'credits', request_row.credits, 'coins', request_row.proposed_coins);
END;
$function$;
REVOKE ALL ON FUNCTION public.admin_review_credit_coin_price_change(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_review_credit_coin_price_change(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_set_certificate_status(_certificate_id uuid, _status text)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $function$
DECLARE
  _owner uuid;
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'not_authorized'; END IF;
  IF _status NOT IN ('valid', 'revoked') THEN RAISE EXCEPTION 'invalid_status'; END IF;
  SELECT user_id INTO _owner FROM public.student_certificates WHERE id = _certificate_id FOR UPDATE;
  IF _owner IS NULL THEN RAISE EXCEPTION 'not_found'; END IF;
  IF _status = 'valid' AND _owner = auth.uid() THEN RAISE EXCEPTION 'own_certificate_restore_requires_independent_admin'; END IF;
  UPDATE public.student_certificates SET status = _status WHERE id = _certificate_id;
  INSERT INTO public.admin_audit_logs (action, actor_user_id, resource_type, resource_id, target_user_id, details)
    VALUES ('certificate_status_changed', auth.uid(), 'student_certificate', _certificate_id::text, _owner,
      jsonb_build_object('status', _status));
END;
$function$;
REVOKE ALL ON FUNCTION public.admin_set_certificate_status(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_certificate_status(uuid, text) TO authenticated, service_role;