ALTER TABLE public.ai_voice_usage_settings
  ADD COLUMN voice_credits_per_session integer NOT NULL DEFAULT 10 CHECK (voice_credits_per_session BETWEEN 0 AND 100),
  ADD COLUMN chat_credits_per_message integer NOT NULL DEFAULT 5 CHECK (chat_credits_per_message BETWEEN 0 AND 100),
  ADD COLUMN voice_billing_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN message_billing_enabled boolean NOT NULL DEFAULT true;

UPDATE public.ai_voice_usage_settings
SET voice_credits_per_session = voice_credits_per_message;

COMMENT ON COLUMN public.ai_voice_usage_settings.voice_credits_per_message IS 'DEPRECATED: replaced by voice_credits_per_session';

ALTER TABLE public.reels_videos
  ADD COLUMN media_type text NOT NULL DEFAULT 'video' CHECK (media_type IN ('video', 'image'));

CREATE TABLE public.ai_credit_daily_usage (
  user_id uuid NOT NULL,
  usage_date date NOT NULL,
  messages_used integer NOT NULL DEFAULT 0 CHECK (messages_used BETWEEN 0 AND 10),
  credits_used integer NOT NULL DEFAULT 0 CHECK (credits_used BETWEEN 0 AND 100),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, usage_date)
);
GRANT SELECT ON public.ai_credit_daily_usage TO authenticated;
GRANT ALL ON public.ai_credit_daily_usage TO service_role;
ALTER TABLE public.ai_credit_daily_usage ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read their own AI credit usage"
  ON public.ai_credit_daily_usage FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE TABLE public.ai_voice_sessions (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL,
  usage_date date NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'ended')),
  charged_credits integer NOT NULL DEFAULT 0 CHECK (charged_credits BETWEEN 0 AND 100),
  premium_at_start boolean NOT NULL DEFAULT false,
  started_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.ai_voice_sessions TO authenticated;
GRANT ALL ON public.ai_voice_sessions TO service_role;
ALTER TABLE public.ai_voice_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read their own AI voice sessions"
  ON public.ai_voice_sessions FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE TABLE public.ai_credit_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  request_id uuid NOT NULL,
  usage_date date NOT NULL,
  transaction_type text NOT NULL CHECK (transaction_type IN ('chat_message', 'voice_session')),
  charged_credits integer NOT NULL DEFAULT 0 CHECK (charged_credits BETWEEN 0 AND 100),
  voice_session_id uuid REFERENCES public.ai_voice_sessions(id),
  premium_at_send boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ai_credit_transactions_unique_request UNIQUE (user_id, request_id)
);
GRANT SELECT ON public.ai_credit_transactions TO authenticated;
GRANT ALL ON public.ai_credit_transactions TO service_role;
ALTER TABLE public.ai_credit_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read their own AI credit transactions"
  ON public.ai_credit_transactions FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX ai_credit_transactions_user_date_idx
  ON public.ai_credit_transactions (user_id, usage_date DESC, created_at DESC);

CREATE TABLE public.ai_update_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  scope text NOT NULL CHECK (scope IN ('personal', 'application')),
  update_name text NOT NULL CHECK (char_length(btrim(update_name)) BETWEEN 1 AND 120),
  target_feature text NOT NULL CHECK (char_length(btrim(target_feature)) BETWEEN 1 AND 120),
  current_configuration text NOT NULL DEFAULT '',
  requested_changes text NOT NULL CHECK (char_length(btrim(requested_changes)) BETWEEN 1 AND 4000),
  description text NOT NULL CHECK (char_length(btrim(description)) BETWEEN 1 AND 4000),
  expected_result text NOT NULL CHECK (char_length(btrim(expected_result)) BETWEEN 1 AND 1000),
  additional_instructions text NOT NULL DEFAULT '',
  personal_setting_key text,
  personal_setting_value text,
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'approved', 'rejected', 'applied')),
  review_note text,
  approved_by uuid,
  approved_at timestamptz,
  applied_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.ai_update_requests TO authenticated;
GRANT ALL ON public.ai_update_requests TO service_role;
ALTER TABLE public.ai_update_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read their own AI update requests"
  ON public.ai_update_requests FOR SELECT TO authenticated
  USING (auth.uid() = user_id);
CREATE INDEX ai_update_requests_scope_status_created_idx
  ON public.ai_update_requests (scope, status, created_at DESC);
CREATE INDEX ai_update_requests_user_created_idx
  ON public.ai_update_requests (user_id, created_at DESC);

INSERT INTO public.ai_credit_daily_usage (user_id, usage_date, messages_used, credits_used, updated_at)
SELECT user_id, usage_date, messages_used, credits_used, updated_at
FROM public.chat_message_daily_usage
ON CONFLICT (user_id, usage_date) DO NOTHING;

INSERT INTO public.ai_credit_transactions
  (id, user_id, request_id, usage_date, transaction_type, charged_credits, premium_at_send, created_at)
SELECT id, user_id, request_id, usage_date, 'chat_message', charged_credits, premium_at_send, created_at
FROM public.chat_message_transactions
ON CONFLICT (user_id, request_id) DO NOTHING;

COMMENT ON TABLE public.chat_message_daily_usage IS 'DEPRECATED: replaced by ai_credit_daily_usage for 5-credit chat messages and session-level voice billing';
COMMENT ON TABLE public.chat_message_transactions IS 'DEPRECATED: replaced by ai_credit_transactions for idempotent chat and voice-session billing';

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
  v_chat_cost integer := 5;
  v_voice_cost integer := 10;
  v_chat_billing_enabled boolean := true;
  v_voice_billing_enabled boolean := true;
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

  INSERT INTO public.ai_credit_daily_usage (user_id, usage_date) VALUES (_user_id, v_today)
    ON CONFLICT (user_id, usage_date) DO NOTHING;
  SELECT messages_used, credits_used INTO v_messages, v_credits
    FROM public.ai_credit_daily_usage WHERE user_id = _user_id AND usage_date = v_today;
  SELECT chat_credits_per_message, voice_credits_per_session, message_billing_enabled, voice_billing_enabled
    INTO v_chat_cost, v_voice_cost, v_chat_billing_enabled, v_voice_billing_enabled
    FROM public.ai_voice_usage_settings WHERE id = true;
  v_chat_cost := COALESCE(v_chat_cost, 5);
  v_voice_cost := COALESCE(v_voice_cost, 10);
  v_chat_billing_enabled := COALESCE(v_chat_billing_enabled, true);
  v_voice_billing_enabled := COALESCE(v_voice_billing_enabled, true);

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
    'credits_per_message', v_chat_cost,
    'voice_credits_per_message', v_voice_cost,
    'voice_credits_per_session', v_voice_cost,
    'message_billing_enabled', v_chat_billing_enabled,
    'voice_billing_enabled', v_voice_billing_enabled,
    'credits_used', CASE WHEN v_premium THEN 0 ELSE v_credits END,
    'reset_at', CASE WHEN v_premium THEN NULL ELSE v_reset_at END
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.consume_ai_message_credit(
  _user_id uuid, _request_id uuid, _is_voice boolean, _voice_session_id uuid
)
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
  v_voice_session_status text;
  v_chat_cost integer := 5;
  v_charge integer := 0;
  v_message_billing_enabled boolean := true;
BEGIN
  IF COALESCE(auth.role(), '') <> 'service_role' THEN RAISE EXCEPTION 'service_role_required'; END IF;
  IF _user_id IS NULL OR _request_id IS NULL THEN RAISE EXCEPTION 'user_and_request_required'; END IF;
  IF COALESCE(_is_voice, false) AND _voice_session_id IS NULL THEN
    v_status := public.get_ai_message_credit_status(_user_id);
    RETURN v_status || jsonb_build_object('allowed', false, 'error', 'voice_session_required');
  END IF;

  INSERT INTO public.ai_credit_daily_usage (user_id, usage_date) VALUES (_user_id, v_today)
    ON CONFLICT (user_id, usage_date) DO NOTHING;
  SELECT messages_used, credits_used INTO v_messages, v_credits
    FROM public.ai_credit_daily_usage WHERE user_id = _user_id AND usage_date = v_today FOR UPDATE;

  SELECT id INTO v_existing FROM public.ai_credit_transactions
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
  SELECT chat_credits_per_message, message_billing_enabled
    INTO v_chat_cost, v_message_billing_enabled FROM public.ai_voice_usage_settings WHERE id = true;
  v_chat_cost := COALESCE(v_chat_cost, 5);
  v_message_billing_enabled := COALESCE(v_message_billing_enabled, true);

  IF COALESCE(_is_voice, false) THEN
    SELECT status INTO v_voice_session_status FROM public.ai_voice_sessions
      WHERE id = _voice_session_id AND user_id = _user_id FOR UPDATE;
    IF NOT FOUND OR v_voice_session_status <> 'active' THEN
      v_status := public.get_ai_message_credit_status(_user_id);
      RETURN v_status || jsonb_build_object('allowed', false, 'error', 'voice_session_invalid');
    END IF;
    INSERT INTO public.ai_credit_transactions
      (user_id, request_id, usage_date, transaction_type, charged_credits, voice_session_id, premium_at_send)
      VALUES (_user_id, _request_id, v_today, 'chat_message', 0, _voice_session_id, v_premium);
    v_status := public.get_ai_message_credit_status(_user_id);
    RETURN v_status || jsonb_build_object('allowed', true, 'error', NULL, 'charged', 0);
  END IF;

  IF NOT v_premium AND v_messages >= 10 THEN
    v_status := public.get_ai_message_credit_status(_user_id);
    RETURN v_status || jsonb_build_object('allowed', false, 'error', 'insufficient_credits');
  END IF;
  IF NOT v_premium AND v_message_billing_enabled THEN v_charge := v_chat_cost; END IF;
  IF NOT v_premium AND v_credits + v_charge > 100 THEN
    v_status := public.get_ai_message_credit_status(_user_id);
    RETURN v_status || jsonb_build_object('allowed', false, 'error', 'insufficient_credits');
  END IF;

  INSERT INTO public.ai_credit_transactions
    (user_id, request_id, usage_date, transaction_type, charged_credits, premium_at_send)
    VALUES (_user_id, _request_id, v_today, 'chat_message', v_charge, v_premium);
  IF NOT v_premium THEN
    UPDATE public.ai_credit_daily_usage
      SET messages_used = messages_used + 1,
          credits_used = credits_used + v_charge,
          updated_at = now()
      WHERE user_id = _user_id AND usage_date = v_today;
  END IF;
  v_status := public.get_ai_message_credit_status(_user_id);
  RETURN v_status || jsonb_build_object('allowed', true, 'error', NULL, 'charged', v_charge);
END;
$function$;

CREATE OR REPLACE FUNCTION public.consume_ai_message_credit(_user_id uuid, _request_id uuid, _is_voice boolean)
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $function$
  SELECT public.consume_ai_message_credit(_user_id, _request_id, _is_voice, NULL);
$function$;

CREATE OR REPLACE FUNCTION public.consume_ai_message_credit(_user_id uuid, _request_id uuid)
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $function$
  SELECT public.consume_ai_message_credit(_user_id, _request_id, false, NULL);
$function$;

CREATE OR REPLACE FUNCTION public.start_ai_voice_session(_user_id uuid, _session_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_today date := (now() AT TIME ZONE 'Asia/Dhaka')::date;
  v_messages integer := 0;
  v_credits integer := 0;
  v_plan_type text;
  v_premium boolean := false;
  v_lifetime_free boolean := false;
  v_coin_trial_expires_at timestamptz;
  v_free_trial_expires_at timestamptz;
  v_voice_cost integer := 10;
  v_voice_enabled boolean := true;
  v_charge integer := 0;
  v_existing public.ai_voice_sessions%ROWTYPE;
  v_status jsonb;
BEGIN
  IF COALESCE(auth.role(), '') <> 'service_role' THEN RAISE EXCEPTION 'service_role_required'; END IF;
  IF _user_id IS NULL OR _session_id IS NULL THEN RAISE EXCEPTION 'user_and_session_required'; END IF;

  INSERT INTO public.ai_credit_daily_usage (user_id, usage_date) VALUES (_user_id, v_today)
    ON CONFLICT (user_id, usage_date) DO NOTHING;
  SELECT messages_used, credits_used INTO v_messages, v_credits
    FROM public.ai_credit_daily_usage WHERE user_id = _user_id AND usage_date = v_today FOR UPDATE;

  SELECT * INTO v_existing FROM public.ai_voice_sessions WHERE id = _session_id FOR UPDATE;
  IF FOUND THEN
    IF v_existing.user_id <> _user_id THEN
      v_status := public.get_ai_message_credit_status(_user_id);
      RETURN v_status || jsonb_build_object('allowed', false, 'error', 'voice_session_invalid');
    END IF;
    v_status := public.get_ai_message_credit_status(_user_id);
    IF v_existing.status = 'active' THEN
      RETURN v_status || jsonb_build_object('allowed', true, 'already_started', true, 'session_id', _session_id, 'charged', v_existing.charged_credits);
    END IF;
    RETURN v_status || jsonb_build_object('allowed', false, 'error', 'voice_session_ended');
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
  SELECT max(expires_at) INTO v_coin_trial_expires_at FROM public.premium_coin_trials
    WHERE user_id = _user_id AND expires_at > now();
  SELECT max(expires_at) INTO v_free_trial_expires_at FROM public.free_premium_trials
    WHERE user_id = _user_id AND expires_at > now();
  v_lifetime_free := public.is_lifetime_free_account(_user_id);
  v_premium := v_premium OR v_coin_trial_expires_at IS NOT NULL OR v_free_trial_expires_at IS NOT NULL OR v_lifetime_free;

  SELECT voice_credits_per_session, voice_billing_enabled
    INTO v_voice_cost, v_voice_enabled FROM public.ai_voice_usage_settings WHERE id = true;
  v_voice_cost := COALESCE(v_voice_cost, 10);
  v_voice_enabled := COALESCE(v_voice_enabled, true);
  IF NOT v_premium AND v_voice_enabled THEN v_charge := v_voice_cost; END IF;
  IF NOT v_premium AND v_credits + v_charge > 100 THEN
    v_status := public.get_ai_message_credit_status(_user_id);
    RETURN v_status || jsonb_build_object('allowed', false, 'error', 'insufficient_credits');
  END IF;

  INSERT INTO public.ai_voice_sessions (id, user_id, usage_date, status, charged_credits, premium_at_start)
    VALUES (_session_id, _user_id, v_today, 'active', v_charge, v_premium);
  INSERT INTO public.ai_credit_transactions
    (user_id, request_id, usage_date, transaction_type, charged_credits, voice_session_id, premium_at_send)
    VALUES (_user_id, _session_id, v_today, 'voice_session', v_charge, _session_id, v_premium);
  UPDATE public.ai_credit_daily_usage SET credits_used = credits_used + v_charge, updated_at = now()
    WHERE user_id = _user_id AND usage_date = v_today;
  v_status := public.get_ai_message_credit_status(_user_id);
  RETURN v_status || jsonb_build_object('allowed', true, 'already_started', false, 'session_id', _session_id, 'charged', v_charge);
END;
$function$;

CREATE OR REPLACE FUNCTION public.end_ai_voice_session(_user_id uuid, _session_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_status text;
BEGIN
  IF COALESCE(auth.role(), '') <> 'service_role' THEN RAISE EXCEPTION 'service_role_required'; END IF;
  IF _user_id IS NULL OR _session_id IS NULL THEN RAISE EXCEPTION 'user_and_session_required'; END IF;

  UPDATE public.ai_voice_sessions SET status = 'ended', ended_at = now()
    WHERE id = _session_id AND user_id = _user_id AND status = 'active';
  IF FOUND THEN RETURN jsonb_build_object('ended', true, 'session_id', _session_id); END IF;
  SELECT status INTO v_status FROM public.ai_voice_sessions WHERE id = _session_id AND user_id = _user_id;
  IF FOUND AND v_status = 'ended' THEN RETURN jsonb_build_object('ended', false, 'already_ended', true, 'session_id', _session_id); END IF;
  RETURN jsonb_build_object('ended', false, 'error', 'voice_session_not_found');
END;
$function$;

REVOKE ALL ON FUNCTION public.get_ai_message_credit_status(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_ai_message_credit_status(uuid) TO service_role;
REVOKE ALL ON FUNCTION public.consume_ai_message_credit(uuid, uuid, boolean, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_ai_message_credit(uuid, uuid, boolean, uuid) TO service_role;
REVOKE ALL ON FUNCTION public.consume_ai_message_credit(uuid, uuid, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_ai_message_credit(uuid, uuid, boolean) TO service_role;
REVOKE ALL ON FUNCTION public.consume_ai_message_credit(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_ai_message_credit(uuid, uuid) TO service_role;
REVOKE ALL ON FUNCTION public.start_ai_voice_session(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.start_ai_voice_session(uuid, uuid) TO service_role;
REVOKE ALL ON FUNCTION public.end_ai_voice_session(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.end_ai_voice_session(uuid, uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.admin_get_ai_credit_settings()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_settings public.ai_voice_usage_settings%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_super_admin() THEN RAISE EXCEPTION 'Super Admin access required'; END IF;
  SELECT * INTO v_settings FROM public.ai_voice_usage_settings WHERE id = true;
  RETURN jsonb_build_object(
    'voice_credits_per_session', COALESCE(v_settings.voice_credits_per_session, 10),
    'chat_credits_per_message', COALESCE(v_settings.chat_credits_per_message, 5),
    'voice_billing_enabled', COALESCE(v_settings.voice_billing_enabled, true),
    'message_billing_enabled', COALESCE(v_settings.message_billing_enabled, true)
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_set_ai_credit_settings(
  _voice_credits_per_session integer,
  _chat_credits_per_message integer,
  _voice_billing_enabled boolean,
  _message_billing_enabled boolean
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_admin_id uuid := auth.uid();
  v_previous public.ai_voice_usage_settings%ROWTYPE;
BEGIN
  IF v_admin_id IS NULL OR NOT public.is_super_admin() THEN RAISE EXCEPTION 'Super Admin access required'; END IF;
  IF _voice_credits_per_session IS NULL OR _voice_credits_per_session NOT BETWEEN 0 AND 100
    OR _chat_credits_per_message IS NULL OR _chat_credits_per_message NOT BETWEEN 0 AND 100
    OR _voice_billing_enabled IS NULL OR _message_billing_enabled IS NULL THEN
    RAISE EXCEPTION 'credit_settings_out_of_range';
  END IF;
  SELECT * INTO v_previous FROM public.ai_voice_usage_settings WHERE id = true FOR UPDATE;
  INSERT INTO public.ai_voice_usage_settings
    (id, voice_credits_per_message, voice_credits_per_session, chat_credits_per_message, voice_billing_enabled, message_billing_enabled, updated_by, updated_at)
    VALUES (true, _voice_credits_per_session, _voice_credits_per_session, _chat_credits_per_message, _voice_billing_enabled, _message_billing_enabled, v_admin_id, now())
    ON CONFLICT (id) DO UPDATE SET
      voice_credits_per_message = EXCLUDED.voice_credits_per_message,
      voice_credits_per_session = EXCLUDED.voice_credits_per_session,
      chat_credits_per_message = EXCLUDED.chat_credits_per_message,
      voice_billing_enabled = EXCLUDED.voice_billing_enabled,
      message_billing_enabled = EXCLUDED.message_billing_enabled,
      updated_by = EXCLUDED.updated_by,
      updated_at = EXCLUDED.updated_at;
  INSERT INTO public.admin_audit_logs (actor_user_id, action, resource_type, resource_id, reason, details)
    VALUES (v_admin_id, 'ai_credits.configure', 'ai_credit_settings', 'global', 'Admin changed AI credit settings',
      jsonb_build_object(
        'previous_voice_session_credits', COALESCE(v_previous.voice_credits_per_session, 10),
        'previous_chat_message_credits', COALESCE(v_previous.chat_credits_per_message, 5),
        'voice_session_credits', _voice_credits_per_session,
        'chat_message_credits', _chat_credits_per_message,
        'voice_billing_enabled', _voice_billing_enabled,
        'message_billing_enabled', _message_billing_enabled
      ));
  RETURN public.admin_get_ai_credit_settings();
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_get_ai_voice_usage_cost()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE v_cost integer;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_super_admin() THEN RAISE EXCEPTION 'Super Admin access required'; END IF;
  SELECT voice_credits_per_session INTO v_cost FROM public.ai_voice_usage_settings WHERE id = true;
  RETURN COALESCE(v_cost, 10);
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_set_ai_voice_usage_cost(_credits integer)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_settings jsonb;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_super_admin() THEN RAISE EXCEPTION 'Super Admin access required'; END IF;
  IF _credits IS NULL OR _credits NOT BETWEEN 0 AND 100 THEN RAISE EXCEPTION 'voice_credit_cost_out_of_range'; END IF;
  v_settings := public.admin_get_ai_credit_settings();
  v_settings := public.admin_set_ai_credit_settings(
    _credits,
    (v_settings->>'chat_credits_per_message')::integer,
    (v_settings->>'voice_billing_enabled')::boolean,
    (v_settings->>'message_billing_enabled')::boolean
  );
  RETURN (v_settings->>'voice_credits_per_session')::integer;
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_get_ai_credit_settings() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_get_ai_credit_settings() TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.admin_set_ai_credit_settings(integer, integer, boolean, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_ai_credit_settings(integer, integer, boolean, boolean) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.admin_get_ai_voice_usage_cost() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_get_ai_voice_usage_cost() TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.admin_set_ai_voice_usage_cost(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_ai_voice_usage_cost(integer) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_list_ai_update_requests(_limit integer DEFAULT 50, _offset integer DEFAULT 0)
RETURNS TABLE (
  id uuid, scope text, update_name text, target_feature text, current_configuration text,
  requested_changes text, description text, expected_result text, additional_instructions text,
  personal_setting_key text, personal_setting_value text, status text, review_note text,
  created_at timestamptz, approved_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_super_admin() THEN RAISE EXCEPTION 'Super Admin access required'; END IF;
  RETURN QUERY
    SELECT r.id, r.scope, r.update_name, r.target_feature, r.current_configuration,
      r.requested_changes, r.description, r.expected_result, r.additional_instructions,
      r.personal_setting_key, r.personal_setting_value, r.status, r.review_note,
      r.created_at, r.approved_at
    FROM public.ai_update_requests r
    WHERE r.scope = 'application'
    ORDER BY r.created_at DESC
    LIMIT GREATEST(1, LEAST(COALESCE(_limit, 50), 100))
    OFFSET GREATEST(COALESCE(_offset, 0), 0);
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_review_ai_update_request(_request_id uuid, _decision text, _review_note text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_admin_id uuid := auth.uid();
  v_request public.ai_update_requests%ROWTYPE;
  v_next_status text;
BEGIN
  IF v_admin_id IS NULL OR NOT public.is_super_admin() THEN RAISE EXCEPTION 'Super Admin access required'; END IF;
  IF _request_id IS NULL OR _decision NOT IN ('approve', 'reject') OR char_length(COALESCE(_review_note, '')) > 1000 THEN
    RAISE EXCEPTION 'invalid_update_review';
  END IF;
  SELECT * INTO v_request FROM public.ai_update_requests WHERE id = _request_id FOR UPDATE;
  IF NOT FOUND OR v_request.scope <> 'application' OR v_request.status <> 'submitted' THEN
    RAISE EXCEPTION 'update_request_not_reviewable';
  END IF;
  v_next_status := CASE WHEN _decision = 'approve' THEN 'approved' ELSE 'rejected' END;
  UPDATE public.ai_update_requests SET status = v_next_status, review_note = NULLIF(btrim(_review_note), ''),
    approved_by = CASE WHEN _decision = 'approve' THEN v_admin_id ELSE NULL END,
    approved_at = CASE WHEN _decision = 'approve' THEN now() ELSE NULL END,
    updated_at = now()
    WHERE id = _request_id;
  INSERT INTO public.admin_audit_logs (actor_user_id, target_user_id, action, resource_type, resource_id, reason, details)
    VALUES (v_admin_id, v_request.user_id, 'ai_update.review', 'ai_update_request', _request_id::text,
      COALESCE(NULLIF(btrim(_review_note), ''), 'Super Admin reviewed an application update request'),
      jsonb_build_object('decision', _decision, 'scope', v_request.scope, 'title', v_request.update_name, 'status', v_next_status));
  RETURN jsonb_build_object('id', _request_id, 'status', v_next_status, 'review_note', NULLIF(btrim(_review_note), ''));
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_list_ai_update_requests(integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_ai_update_requests(integer, integer) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.admin_review_ai_update_request(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_review_ai_update_request(uuid, text, text) TO authenticated, service_role;