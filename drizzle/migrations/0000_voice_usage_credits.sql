CREATE TABLE public.ai_voice_usage_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  voice_credits_per_message integer NOT NULL DEFAULT 10 CHECK (voice_credits_per_message BETWEEN 0 AND 100),
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.ai_voice_usage_settings TO service_role;
ALTER TABLE public.ai_voice_usage_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service role manages AI voice usage settings"
  ON public.ai_voice_usage_settings
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
INSERT INTO public.ai_voice_usage_settings (id, voice_credits_per_message)
VALUES (true, 10)
ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.admin_get_ai_voice_usage_cost()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_cost integer;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'Super Admin access required';
  END IF;
  SELECT voice_credits_per_message INTO v_cost
    FROM public.ai_voice_usage_settings WHERE id = true;
  RETURN COALESCE(v_cost, 10);
END;
$function$;
REVOKE ALL ON FUNCTION public.admin_get_ai_voice_usage_cost() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_get_ai_voice_usage_cost() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_set_ai_voice_usage_cost(_credits integer)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_admin_id uuid := auth.uid();
  v_previous integer;
BEGIN
  IF v_admin_id IS NULL OR NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'Super Admin access required';
  END IF;
  IF _credits IS NULL OR _credits < 0 OR _credits > 100 THEN
    RAISE EXCEPTION 'voice_credit_cost_out_of_range';
  END IF;
  SELECT voice_credits_per_message INTO v_previous
    FROM public.ai_voice_usage_settings WHERE id = true FOR UPDATE;
  INSERT INTO public.ai_voice_usage_settings (id, voice_credits_per_message, updated_by, updated_at)
    VALUES (true, _credits, v_admin_id, now())
    ON CONFLICT (id) DO UPDATE SET
      voice_credits_per_message = EXCLUDED.voice_credits_per_message,
      updated_by = EXCLUDED.updated_by,
      updated_at = EXCLUDED.updated_at;
  INSERT INTO public.admin_audit_logs (actor_user_id, action, resource_type, resource_id, reason, details)
    VALUES (v_admin_id, 'ai_voice.configure', 'ai_voice_usage', 'global', 'Admin changed voice assistant credit cost',
      jsonb_build_object('previous_credits', COALESCE(v_previous, 10), 'voice_credits_per_message', _credits));
  RETURN _credits;
END;
$function$;
REVOKE ALL ON FUNCTION public.admin_set_ai_voice_usage_cost(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_ai_voice_usage_cost(integer) TO authenticated, service_role;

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
  v_voice_cost integer := 10;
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
  SELECT voice_credits_per_message INTO v_voice_cost FROM public.ai_voice_usage_settings WHERE id = true;
  v_voice_cost := COALESCE(v_voice_cost, 10);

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
    'voice_credits_per_message', v_voice_cost,
    'credits_used', CASE WHEN v_premium THEN 0 ELSE v_credits END,
    'reset_at', CASE WHEN v_premium THEN NULL ELSE v_reset_at END
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.consume_ai_message_credit(_user_id uuid, _request_id uuid, _is_voice boolean)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_today date := (now() AT TIME ZONE 'Asia/Dhaka')::date;
  v_messages integer := 0;
  v_credits integer := 0;
  v_premium boolean := false;
  v_lifetime_free boolean := false;
  v_existing uuid;
  v_status jsonb;
  v_plan_type text;
  v_free_trial_expires_at timestamptz;
  v_charge integer := 10;
BEGIN
  IF COALESCE(auth.role(), '') <> 'service_role' THEN RAISE EXCEPTION 'service_role_required'; END IF;
  IF _user_id IS NULL OR _request_id IS NULL THEN RAISE EXCEPTION 'user_and_request_required'; END IF;

  IF _is_voice THEN
    SELECT voice_credits_per_message INTO v_charge
      FROM public.ai_voice_usage_settings WHERE id = true;
    v_charge := COALESCE(v_charge, 10);
  END IF;

  INSERT INTO public.chat_message_daily_usage (user_id, usage_date) VALUES (_user_id, v_today)
    ON CONFLICT (user_id, usage_date) DO NOTHING;
  SELECT messages_used, credits_used INTO v_messages, v_credits FROM public.chat_message_daily_usage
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

  IF NOT v_premium AND (v_messages >= 10 OR v_credits + v_charge > 100) THEN
    v_status := public.get_ai_message_credit_status(_user_id);
    RETURN v_status || jsonb_build_object('allowed', false, 'error', 'insufficient_credits');
  END IF;

  INSERT INTO public.chat_message_transactions (user_id, request_id, usage_date, charged_credits, premium_at_send)
    VALUES (_user_id, _request_id, v_today, CASE WHEN v_premium THEN 0 ELSE v_charge END, v_premium);
  IF NOT v_premium THEN
    UPDATE public.chat_message_daily_usage
      SET messages_used = messages_used + 1,
          credits_used = credits_used + v_charge,
          updated_at = now()
      WHERE user_id = _user_id AND usage_date = v_today;
  END IF;
  v_status := public.get_ai_message_credit_status(_user_id);
  RETURN v_status || jsonb_build_object('allowed', true, 'error', NULL, 'charged', CASE WHEN v_premium THEN 0 ELSE v_charge END);
END;
$function$;
REVOKE ALL ON FUNCTION public.consume_ai_message_credit(uuid, uuid, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_ai_message_credit(uuid, uuid, boolean) TO service_role;