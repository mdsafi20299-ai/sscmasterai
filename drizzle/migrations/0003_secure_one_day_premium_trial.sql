ALTER TABLE public.profiles
  ADD COLUMN age smallint CHECK (age IS NULL OR age BETWEEN 0 AND 120);

CREATE TABLE public.free_premium_trials (
  user_id uuid PRIMARY KEY,
  started_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.free_premium_trials TO authenticated;
GRANT ALL ON public.free_premium_trials TO service_role;
ALTER TABLE public.free_premium_trials ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read their own free Premium trial"
  ON public.free_premium_trials
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.start_free_premium_trial()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_started_at timestamptz;
  v_expires_at timestamptz;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'login_required';
  END IF;

  IF public.is_lifetime_free_account(v_user_id)
    OR EXISTS (
      SELECT 1 FROM public.subscriptions
      WHERE user_id = v_user_id AND status = 'active' AND expires_at > now()
    )
    OR EXISTS (
      SELECT 1 FROM public.premium_coin_trials
      WHERE user_id = v_user_id AND expires_at > now()
    ) THEN
    RETURN jsonb_build_object('status', 'premium_active');
  END IF;

  INSERT INTO public.free_premium_trials (user_id, started_at, expires_at)
  VALUES (v_user_id, now(), now() + interval '1 day')
  ON CONFLICT (user_id) DO NOTHING
  RETURNING started_at, expires_at INTO v_started_at, v_expires_at;

  IF FOUND THEN
    RETURN jsonb_build_object('status', 'started', 'started_at', v_started_at, 'expires_at', v_expires_at);
  END IF;

  SELECT started_at, expires_at INTO v_started_at, v_expires_at
  FROM public.free_premium_trials
  WHERE user_id = v_user_id;

  RETURN jsonb_build_object('status', 'already_used', 'started_at', v_started_at, 'expires_at', v_expires_at);
END;
$function$;
REVOKE ALL ON FUNCTION public.start_free_premium_trial() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.start_free_premium_trial() TO authenticated;

CREATE OR REPLACE FUNCTION public.get_ai_message_credit_status(_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_today date := (now() AT TIME ZONE 'Asia/Dhaka')::date;
  v_reset_at timestamptz;
  v_messages integer := 0;
  v_credits integer := 0;
  v_plan_type text;
  v_coin_trial_expires_at timestamptz;
  v_free_trial_expires_at timestamptz;
  v_premium boolean := false;
  v_lifetime_free boolean := false;
  v_plan_label text;
BEGIN
  IF COALESCE(auth.role(), '') <> 'service_role' THEN RAISE EXCEPTION 'service_role_required'; END IF;
  IF _user_id IS NULL THEN RAISE EXCEPTION 'user_required'; END IF;

  UPDATE public.subscriptions SET status = 'expired'
    WHERE user_id = _user_id AND status = 'active' AND expires_at <= now();
  SELECT plan_type INTO v_plan_type FROM public.subscriptions
    WHERE user_id = _user_id AND status = 'active' AND expires_at > now()
    ORDER BY expires_at DESC LIMIT 1;
  v_premium := FOUND;
  SELECT max(expires_at) INTO v_coin_trial_expires_at FROM public.premium_coin_trials
    WHERE user_id = _user_id AND expires_at > now();
  SELECT max(expires_at) INTO v_free_trial_expires_at FROM public.free_premium_trials
    WHERE user_id = _user_id AND expires_at > now();
  v_lifetime_free := public.is_lifetime_free_account(_user_id);
  v_premium := v_premium OR v_coin_trial_expires_at IS NOT NULL OR v_free_trial_expires_at IS NOT NULL OR v_lifetime_free;

  INSERT INTO public.chat_message_daily_usage (user_id, usage_date) VALUES (_user_id, v_today)
    ON CONFLICT (user_id, usage_date) DO NOTHING;
  SELECT messages_used, credits_used INTO v_messages, v_credits FROM public.chat_message_daily_usage
    WHERE user_id = _user_id AND usage_date = v_today;

  v_reset_at := ((v_today + 1)::timestamp AT TIME ZONE 'Asia/Dhaka');
  v_plan_label := CASE
    WHEN v_lifetime_free THEN 'LIFETIME PREMIUM'
    WHEN v_plan_type = 'monthly' THEN '1 MONTH CREDIT'
    WHEN v_plan_type IN ('three_month', '3_month') THEN '3 MONTH CREDIT'
    WHEN v_plan_type = 'halfYearly' THEN '6 MONTH CREDIT'
    WHEN v_plan_type = 'yearly' THEN '12 MONTH CREDIT'
    WHEN v_plan_type = 'lifetime' THEN 'LIFETIME PREMIUM'
    WHEN v_free_trial_expires_at IS NOT NULL THEN 'FREE PREMIUM TRIAL'
    WHEN v_coin_trial_expires_at IS NOT NULL THEN 'COIN PREMIUM TRIAL'
    WHEN v_premium THEN 'PREMIUM ACTIVE'
    ELSE 'FREE PLAN'
  END;

  RETURN jsonb_build_object(
    'premium', v_premium,
    'plan_type', CASE WHEN v_premium THEN COALESCE(v_plan_type, CASE WHEN v_lifetime_free THEN 'lifetime' WHEN v_free_trial_expires_at IS NOT NULL THEN 'free_trial' WHEN v_coin_trial_expires_at IS NOT NULL THEN 'coin_trial' ELSE NULL END) ELSE NULL END,
    'plan_label', v_plan_label,
    'limit', CASE WHEN v_premium THEN NULL ELSE 100 END,
    'used', CASE WHEN v_premium THEN 0 ELSE v_credits END,
    'remaining', CASE WHEN v_premium THEN NULL ELSE GREATEST(0, 100 - v_credits) END,
    'messages_used', CASE WHEN v_premium THEN 0 ELSE v_messages END,
    'message_limit', CASE WHEN v_premium THEN NULL ELSE 10 END,
    'messages_remaining', CASE WHEN v_premium THEN NULL ELSE GREATEST(0, 10 - v_messages) END,
    'credits_per_message', 10,
    'credits_used', CASE WHEN v_premium THEN 0 ELSE v_credits END,
    'reset_at', CASE WHEN v_premium THEN NULL ELSE v_reset_at END
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.consume_ai_message_credit(_user_id uuid, _request_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_today date := (now() AT TIME ZONE 'Asia/Dhaka')::date;
  v_messages integer := 0;
  v_premium boolean := false;
  v_lifetime_free boolean := false;
  v_existing uuid;
  v_status jsonb;
  v_plan_type text;
  v_free_trial_expires_at timestamptz;
BEGIN
  IF COALESCE(auth.role(), '') <> 'service_role' THEN RAISE EXCEPTION 'service_role_required'; END IF;
  IF _user_id IS NULL OR _request_id IS NULL THEN RAISE EXCEPTION 'user_and_request_required'; END IF;

  INSERT INTO public.chat_message_daily_usage (user_id, usage_date) VALUES (_user_id, v_today)
    ON CONFLICT (user_id, usage_date) DO NOTHING;
  SELECT messages_used INTO v_messages FROM public.chat_message_daily_usage
    WHERE user_id = _user_id AND usage_date = v_today FOR UPDATE;

  SELECT id INTO v_existing FROM public.chat_message_transactions
    WHERE user_id = _user_id AND request_id = _request_id;
  IF FOUND THEN
    v_status := public.get_ai_message_credit_status(_user_id);
    RETURN v_status || jsonb_build_object('allowed', false, 'error', 'duplicate_request');
  END IF;

  UPDATE public.subscriptions SET status = 'expired'
    WHERE user_id = _user_id AND status = 'active' AND expires_at <= now();
  SELECT plan_type INTO v_plan_type FROM public.subscriptions
    WHERE user_id = _user_id AND status = 'active' AND expires_at > now()
    ORDER BY expires_at DESC LIMIT 1;
  v_premium := FOUND;
  IF NOT v_premium THEN
    SELECT EXISTS (SELECT 1 FROM public.premium_coin_trials WHERE user_id = _user_id AND expires_at > now()) INTO v_premium;
  END IF;
  SELECT max(expires_at) INTO v_free_trial_expires_at FROM public.free_premium_trials
    WHERE user_id = _user_id AND expires_at > now();
  v_premium := v_premium OR v_free_trial_expires_at IS NOT NULL;
  v_lifetime_free := public.is_lifetime_free_account(_user_id);
  v_premium := v_premium OR v_lifetime_free;

  IF NOT v_premium AND v_messages >= 10 THEN
    v_status := public.get_ai_message_credit_status(_user_id);
    RETURN v_status || jsonb_build_object('allowed', false, 'error', 'insufficient_credits');
  END IF;

  INSERT INTO public.chat_message_transactions (user_id, request_id, usage_date, charged_credits, premium_at_send)
    VALUES (_user_id, _request_id, v_today, CASE WHEN v_premium THEN 0 ELSE 10 END, v_premium);
  IF NOT v_premium THEN
    UPDATE public.chat_message_daily_usage SET messages_used = messages_used + 1, credits_used = credits_used + 10, updated_at = now()
      WHERE user_id = _user_id AND usage_date = v_today;
  END IF;
  v_status := public.get_ai_message_credit_status(_user_id);
  RETURN v_status || jsonb_build_object('allowed', true, 'error', NULL, 'charged', CASE WHEN v_premium THEN 0 ELSE 10 END);
END;
$function$;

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

  v_premium := FOUND
    OR EXISTS (SELECT 1 FROM public.premium_coin_trials WHERE user_id = _user_id AND expires_at > now())
    OR EXISTS (SELECT 1 FROM public.free_premium_trials WHERE user_id = _user_id AND expires_at > now())
    OR public.is_lifetime_free_account(_user_id);
  v_reset_at := ((v_today + 1)::timestamp AT TIME ZONE 'Asia/Dhaka');
  v_plan_label := CASE v_plan_type
    WHEN 'monthly' THEN '1 MONTH CREDIT'
    WHEN 'three_month' THEN '3 MONTH CREDIT'
    WHEN '3_month' THEN '3 MONTH CREDIT'
    WHEN 'halfYearly' THEN '6 MONTH CREDIT'
    WHEN 'yearly' THEN '12 MONTH CREDIT'
    WHEN 'lifetime' THEN 'LIFETIME PREMIUM'
    ELSE CASE WHEN v_premium THEN 'PREMIUM ACTIVE' ELSE 'FREE PLAN' END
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
  ) OR EXISTS (
    SELECT 1 FROM public.premium_coin_trials
    WHERE user_id = _user_id AND expires_at > now()
  ) OR EXISTS (
    SELECT 1 FROM public.free_premium_trials
    WHERE user_id = _user_id AND expires_at > now()
  ) OR public.is_lifetime_free_account(_user_id) INTO v_premium;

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