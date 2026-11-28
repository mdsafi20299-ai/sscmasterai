COMMENT ON TABLE public.chat_credit_daily_usage IS 'DEPRECATED: legacy character-based quota; daily AI message credits use public.chat_message_daily_usage.';
COMMENT ON TABLE public.chat_credit_transactions IS 'DEPRECATED: legacy character-based ledger; daily AI message transactions use public.chat_message_transactions.';

CREATE OR REPLACE FUNCTION public.is_lifetime_free_account(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
  SELECT COALESCE(EXISTS (
    SELECT 1 FROM auth.users u
    WHERE u.id = _user_id AND lower(u.email) IN (
      'ibrahim01866094978@gmail.com',
      'mdsafi20277@gmail.com',
      'mdsafi20200@gmail.com'
    )
  ), false)
$function$;
REVOKE ALL ON FUNCTION public.is_lifetime_free_account(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_lifetime_free_account(uuid) TO service_role;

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
  v_trial_expires_at timestamptz;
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
  SELECT max(expires_at) INTO v_trial_expires_at FROM public.premium_coin_trials
    WHERE user_id = _user_id AND expires_at > now();
  v_lifetime_free := public.is_lifetime_free_account(_user_id);
  v_premium := v_premium OR v_trial_expires_at IS NOT NULL OR v_lifetime_free;

  INSERT INTO public.chat_message_daily_usage (user_id, usage_date) VALUES (_user_id, v_today)
    ON CONFLICT (user_id, usage_date) DO NOTHING;
  SELECT messages_used, credits_used INTO v_messages, v_credits FROM public.chat_message_daily_usage
    WHERE user_id = _user_id AND usage_date = v_today;

  v_reset_at := ((v_today + 1)::timestamp AT TIME ZONE 'Asia/Dhaka');
  v_plan_label := CASE
    WHEN v_lifetime_free THEN 'LIFETIME PREMIUM'
    WHEN v_trial_expires_at IS NOT NULL AND v_plan_type IS NULL THEN 'COIN PREMIUM TRIAL'
    WHEN v_plan_type = 'monthly' THEN '1 MONTH CREDIT'
    WHEN v_plan_type IN ('three_month', '3_month') THEN '3 MONTH CREDIT'
    WHEN v_plan_type = 'halfYearly' THEN '6 MONTH CREDIT'
    WHEN v_plan_type = 'yearly' THEN '12 MONTH CREDIT'
    WHEN v_plan_type = 'lifetime' THEN 'LIFETIME PREMIUM'
    WHEN v_premium THEN 'PREMIUM ACTIVE'
    ELSE 'FREE PLAN'
  END;

  RETURN jsonb_build_object(
    'premium', v_premium,
    'plan_type', CASE WHEN v_premium THEN COALESCE(v_plan_type, CASE WHEN v_lifetime_free THEN 'lifetime' WHEN v_trial_expires_at IS NOT NULL THEN 'coin_trial' ELSE NULL END) ELSE NULL END,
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

CREATE TABLE public.ai_model_execution_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  request_id uuid NOT NULL,
  model_slot_id text NOT NULL,
  model_id text NOT NULL,
  status text NOT NULL,
  latency_ms integer,
  error_code text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ai_model_execution_logs_unique_run UNIQUE (user_id, request_id, model_slot_id),
  CONSTRAINT ai_model_execution_logs_status_check CHECK (status IN ('completed', 'failed')),
  CONSTRAINT ai_model_execution_logs_latency_check CHECK (latency_ms IS NULL OR latency_ms >= 0)
);
GRANT SELECT ON public.ai_model_execution_logs TO authenticated;
GRANT ALL ON public.ai_model_execution_logs TO service_role;
ALTER TABLE public.ai_model_execution_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Super Admins read AI model execution metrics" ON public.ai_model_execution_logs FOR SELECT TO authenticated USING (public.is_super_admin());
CREATE INDEX ai_model_execution_logs_created_idx ON public.ai_model_execution_logs (created_at DESC);
CREATE INDEX ai_model_execution_logs_slot_created_idx ON public.ai_model_execution_logs (model_slot_id, created_at DESC);