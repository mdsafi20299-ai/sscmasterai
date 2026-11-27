CREATE TABLE public.chat_credit_daily_usage (
  user_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  usage_date date NOT NULL,
  characters_used integer NOT NULL DEFAULT 0 CHECK (characters_used >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, usage_date)
);
GRANT SELECT ON public.chat_credit_daily_usage TO authenticated;
GRANT ALL ON public.chat_credit_daily_usage TO service_role;
ALTER TABLE public.chat_credit_daily_usage ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read their own chat credit usage" ON public.chat_credit_daily_usage
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);

CREATE TABLE public.chat_credit_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  request_id uuid NOT NULL,
  usage_date date NOT NULL,
  message_characters integer NOT NULL CHECK (message_characters >= 0),
  charged_characters integer NOT NULL DEFAULT 0 CHECK (charged_characters >= 0),
  premium_at_send boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, request_id)
);
GRANT SELECT ON public.chat_credit_transactions TO authenticated;
GRANT ALL ON public.chat_credit_transactions TO service_role;
ALTER TABLE public.chat_credit_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read their own chat credit transactions" ON public.chat_credit_transactions
  FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);

CREATE OR REPLACE FUNCTION public.get_chat_credit_status(_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_today date := (now() AT TIME ZONE 'Asia/Dhaka')::date;
  v_reset_at timestamptz;
  v_used integer := 0;
  v_plan_type text;
  v_expires_at timestamptz;
  v_premium boolean := false;
  v_plan_label text;
BEGIN
  IF _user_id IS NULL THEN RAISE EXCEPTION 'user_required'; END IF;

  UPDATE public.subscriptions
    SET status = 'expired'
    WHERE user_id = _user_id AND status = 'active' AND expires_at <= now();

  INSERT INTO public.chat_credit_daily_usage (user_id, usage_date)
    VALUES (_user_id, v_today)
    ON CONFLICT (user_id, usage_date) DO NOTHING;

  SELECT characters_used INTO v_used
    FROM public.chat_credit_daily_usage
    WHERE user_id = _user_id AND usage_date = v_today;

  SELECT plan_type, expires_at INTO v_plan_type, v_expires_at
    FROM public.subscriptions
    WHERE user_id = _user_id AND status = 'active' AND expires_at > now()
    ORDER BY expires_at DESC LIMIT 1;

  v_premium := FOUND;
  v_reset_at := ((v_today + 1)::timestamp AT TIME ZONE 'Asia/Dhaka');
  v_plan_label := CASE v_plan_type
    WHEN 'monthly' THEN '1 MONTH CREDIT'
    WHEN 'three_month' THEN '3 MONTH CREDIT'
    WHEN '3_month' THEN '3 MONTH CREDIT'
    WHEN 'halfYearly' THEN '6 MONTH CREDIT'
    WHEN 'yearly' THEN '12 MONTH CREDIT'
    WHEN 'lifetime' THEN 'LIFETIME PREMIUM'
    ELSE 'PREMIUM ACTIVE'
  END;

  RETURN jsonb_build_object(
    'premium', v_premium,
    'plan_type', CASE WHEN v_premium THEN v_plan_type ELSE NULL END,
    'plan_label', CASE WHEN v_premium THEN v_plan_label ELSE 'FREE PLAN' END,
    'limit', CASE WHEN v_premium THEN NULL ELSE 50 END,
    'used', CASE WHEN v_premium THEN 0 ELSE v_used END,
    'remaining', CASE WHEN v_premium THEN NULL ELSE GREATEST(0, 50 - v_used) END,
    'reset_at', CASE WHEN v_premium THEN NULL ELSE v_reset_at END
  );
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.get_chat_credit_status(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_chat_credit_status(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.consume_chat_credits(_user_id uuid, _request_id uuid, _characters integer)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_today date := (now() AT TIME ZONE 'Asia/Dhaka')::date;
  v_used integer := 0;
  v_premium boolean := false;
  v_existing uuid;
  v_status jsonb;
BEGIN
  IF _user_id IS NULL OR _request_id IS NULL THEN RAISE EXCEPTION 'user_and_request_required'; END IF;
  IF _characters IS NULL OR _characters < 0 OR _characters > 200000 THEN RAISE EXCEPTION 'invalid_character_count'; END IF;

  UPDATE public.subscriptions
    SET status = 'expired'
    WHERE user_id = _user_id AND status = 'active' AND expires_at <= now();

  INSERT INTO public.chat_credit_daily_usage (user_id, usage_date)
    VALUES (_user_id, v_today)
    ON CONFLICT (user_id, usage_date) DO NOTHING;

  SELECT characters_used INTO v_used
    FROM public.chat_credit_daily_usage
    WHERE user_id = _user_id AND usage_date = v_today
    FOR UPDATE;

  SELECT id INTO v_existing
    FROM public.chat_credit_transactions
    WHERE user_id = _user_id AND request_id = _request_id;
  IF FOUND THEN
    v_status := public.get_chat_credit_status(_user_id);
    RETURN v_status || jsonb_build_object('allowed', false, 'error', 'duplicate_request');
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.subscriptions
    WHERE user_id = _user_id AND status = 'active' AND expires_at > now()
  ) INTO v_premium;

  IF NOT v_premium AND v_used + _characters > 50 THEN
    v_status := public.get_chat_credit_status(_user_id);
    RETURN v_status || jsonb_build_object('allowed', false, 'error', 'insufficient_credits');
  END IF;

  INSERT INTO public.chat_credit_transactions
    (user_id, request_id, usage_date, message_characters, charged_characters, premium_at_send)
    VALUES (_user_id, _request_id, v_today, _characters, CASE WHEN v_premium THEN 0 ELSE _characters END, v_premium);

  IF NOT v_premium THEN
    UPDATE public.chat_credit_daily_usage
      SET characters_used = characters_used + _characters, updated_at = now()
      WHERE user_id = _user_id AND usage_date = v_today;
  END IF;

  v_status := public.get_chat_credit_status(_user_id);
  RETURN v_status || jsonb_build_object('allowed', true, 'error', NULL, 'charged', CASE WHEN v_premium THEN 0 ELSE _characters END);
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.consume_chat_credits(uuid, uuid, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_chat_credits(uuid, uuid, integer) TO service_role;

REVOKE ALL ON public.subscriptions FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.subscriptions TO authenticated;
GRANT ALL ON public.subscriptions TO service_role;
DROP POLICY IF EXISTS "Users can create their own subscription" ON public.subscriptions;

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
  IF _plan_type NOT IN ('monthly', 'halfYearly', 'yearly', 'lifetime') THEN RAISE EXCEPTION 'invalid_plan'; END IF;
  IF _payment_method NOT IN ('bkash', 'nagad') THEN RAISE EXCEPTION 'invalid_payment_method'; END IF;
  IF _transaction_id IS NULL OR length(btrim(_transaction_id)) < 3 OR length(_transaction_id) > 120 THEN RAISE EXCEPTION 'invalid_transaction_id'; END IF;
  IF _screenshot_url IS NOT NULL AND left(_screenshot_url, length(v_user_id::text) + 1) <> v_user_id::text || '/' THEN RAISE EXCEPTION 'invalid_screenshot_path'; END IF;

  v_amount := CASE _plan_type
    WHEN 'monthly' THEN 122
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

CREATE OR REPLACE FUNCTION public.admin_list_user_profiles()
RETURNS TABLE (
  id uuid,
  email text,
  full_name text,
  ssc_batch text,
  phone text,
  created_at timestamptz,
  last_sign_in_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'not authorized'; END IF;
  RETURN QUERY
    SELECT u.id, u.email::text, p.full_name, p.ssc_batch, p.phone, u.created_at, u.last_sign_in_at
    FROM auth.users AS u
    LEFT JOIN public.profiles AS p ON p.user_id = u.id
    ORDER BY u.created_at DESC
    LIMIT 500;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.admin_list_user_profiles() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_user_profiles() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_list_pending_subscriptions()
RETURNS TABLE (
  id uuid,
  email text,
  full_name text,
  plan_type text,
  amount integer,
  payment_method text,
  transaction_id text,
  screenshot_url text,
  created_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'not authorized'; END IF;
  RETURN QUERY
    SELECT s.id, u.email::text, p.full_name, s.plan_type, s.amount, s.payment_method, s.transaction_id, s.screenshot_url, s.created_at
    FROM public.subscriptions AS s
    JOIN auth.users AS u ON u.id = s.user_id
    LEFT JOIN public.profiles AS p ON p.user_id = s.user_id
    WHERE s.status = 'pending'
    ORDER BY s.created_at ASC
    LIMIT 100;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.admin_list_pending_subscriptions() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_pending_subscriptions() TO authenticated, service_role;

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