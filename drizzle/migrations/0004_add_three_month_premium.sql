CREATE OR REPLACE FUNCTION public.request_premium_subscription(
  _plan_type text,
  _payment_method text,
  _transaction_id text,
  _screenshot_url text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_amount integer;
  v_id uuid;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'login_required'; END IF;
  IF _plan_type NOT IN ('monthly', 'three_month', 'halfYearly', 'yearly', 'lifetime') THEN RAISE EXCEPTION 'invalid_plan'; END IF;
  IF _payment_method NOT IN ('bkash', 'nagad') THEN RAISE EXCEPTION 'invalid_payment_method'; END IF;
  IF _transaction_id IS NULL OR length(btrim(_transaction_id)) < 3 OR length(_transaction_id) > 120 THEN RAISE EXCEPTION 'invalid_transaction_id'; END IF;
  IF _screenshot_url IS NOT NULL AND left(_screenshot_url, length(v_user_id::text) + 1) <> v_user_id::text || '/' THEN RAISE EXCEPTION 'invalid_screenshot_path'; END IF;

  v_amount := CASE _plan_type
    WHEN 'monthly' THEN 122
    WHEN 'three_month' THEN 320
    WHEN 'halfYearly' THEN 650
    WHEN 'yearly' THEN 1199
    WHEN 'lifetime' THEN 11999
  END;

  INSERT INTO public.subscriptions (user_id, plan, status, amount, payment_method, transaction_id, expires_at, plan_type, screenshot_url)
    VALUES (v_user_id, 'premium', 'pending', v_amount, _payment_method, btrim(_transaction_id), now(), _plan_type, _screenshot_url)
    RETURNING id INTO v_id;
  RETURN v_id;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.request_premium_subscription(text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_premium_subscription(text, text, text, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_review_subscription(_subscription_id uuid, _decision text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_status text;
  v_days integer;
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'not authorized'; END IF;
  IF _decision NOT IN ('approve', 'reject') THEN RAISE EXCEPTION 'invalid_decision'; END IF;

  SELECT status INTO v_status
    FROM public.subscriptions
    WHERE id = _subscription_id
    FOR UPDATE;
  IF NOT FOUND OR v_status <> 'pending' THEN RAISE EXCEPTION 'pending_subscription_not_found'; END IF;

  IF _decision = 'reject' THEN
    UPDATE public.subscriptions SET status = 'rejected' WHERE id = _subscription_id;
    RETURN true;
  END IF;

  SELECT CASE plan_type
    WHEN 'monthly' THEN 30
    WHEN 'three_month' THEN 90
    WHEN 'halfYearly' THEN 182
    WHEN 'yearly' THEN 365
    WHEN 'lifetime' THEN 36500
    ELSE NULL
  END INTO v_days
  FROM public.subscriptions WHERE id = _subscription_id;
  IF v_days IS NULL THEN RAISE EXCEPTION 'unsupported_subscription_duration'; END IF;

  UPDATE public.subscriptions
    SET status = 'active', expires_at = now() + make_interval(days => v_days)
    WHERE id = _subscription_id;
  RETURN true;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.admin_review_subscription(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_review_subscription(uuid, text) TO authenticated, service_role;