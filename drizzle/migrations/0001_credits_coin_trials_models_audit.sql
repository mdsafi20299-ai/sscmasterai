CREATE TABLE public.chat_message_daily_usage (
  user_id uuid NOT NULL,
  usage_date date NOT NULL,
  messages_used integer NOT NULL DEFAULT 0,
  credits_used integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, usage_date),
  CONSTRAINT chat_message_daily_usage_messages_check CHECK (messages_used BETWEEN 0 AND 10),
  CONSTRAINT chat_message_daily_usage_credits_check CHECK (credits_used BETWEEN 0 AND 100 AND credits_used = messages_used * 10)
);
GRANT SELECT ON public.chat_message_daily_usage TO authenticated;
GRANT ALL ON public.chat_message_daily_usage TO service_role;
ALTER TABLE public.chat_message_daily_usage ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own daily AI message usage" ON public.chat_message_daily_usage FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

CREATE TABLE public.chat_message_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  request_id uuid NOT NULL,
  usage_date date NOT NULL,
  charged_credits integer NOT NULL DEFAULT 0,
  premium_at_send boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chat_message_transactions_unique_request UNIQUE (user_id, request_id),
  CONSTRAINT chat_message_transactions_charge_check CHECK (charged_credits IN (0, 10))
);
GRANT SELECT ON public.chat_message_transactions TO authenticated;
GRANT ALL ON public.chat_message_transactions TO service_role;
ALTER TABLE public.chat_message_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own AI message transactions" ON public.chat_message_transactions FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

CREATE TABLE public.premium_coin_trials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  request_id uuid NOT NULL,
  coins_spent integer NOT NULL,
  duration_minutes integer NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT premium_coin_trials_unique_request UNIQUE (user_id, request_id),
  CONSTRAINT premium_coin_trials_package_check CHECK ((coins_spent = 500 AND duration_minutes = 30) OR (coins_spent = 1000 AND duration_minutes = 60)),
  CONSTRAINT premium_coin_trials_expiry_check CHECK (expires_at > started_at)
);
GRANT SELECT ON public.premium_coin_trials TO authenticated;
GRANT ALL ON public.premium_coin_trials TO service_role;
ALTER TABLE public.premium_coin_trials ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own coin Premium trials" ON public.premium_coin_trials FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Super Admins read coin Premium trials" ON public.premium_coin_trials FOR SELECT TO authenticated USING (public.is_super_admin());

CREATE TABLE public.ai_model_slots (
  id text PRIMARY KEY,
  display_name text NOT NULL,
  provider text NOT NULL,
  model_id text NOT NULL UNIQUE,
  is_enabled boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ai_model_slots_name_check CHECK (char_length(btrim(display_name)) BETWEEN 1 AND 60),
  CONSTRAINT ai_model_slots_provider_check CHECK (provider IN ('openai', 'google')),
  CONSTRAINT ai_model_slots_model_check CHECK (model_id IN (
    'openai/gpt-6-astra', 'openai/gpt-6-sol', 'openai/gpt-6.2-astra', 'openai/gpt-5.5',
    'google/gemini-3.1-pro-preview', 'google/gemini-3.5-flash', 'google/gemini-4-neon'
  ))
);
GRANT SELECT, INSERT, UPDATE ON public.ai_model_slots TO authenticated;
GRANT ALL ON public.ai_model_slots TO service_role;
ALTER TABLE public.ai_model_slots ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read enabled AI model slots" ON public.ai_model_slots FOR SELECT TO authenticated USING (is_enabled OR public.is_super_admin());
CREATE POLICY "Super Admins manage AI model slots" ON public.ai_model_slots FOR ALL TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());
INSERT INTO public.ai_model_slots (id, display_name, provider, model_id, is_enabled, sort_order) VALUES
  ('model-01', 'GPT-6 Astra', 'openai', 'openai/gpt-6-astra', true, 1),
  ('model-02', 'GPT-6 Sol', 'openai', 'openai/gpt-6-sol', true, 2),
  ('model-03', 'GPT-6.2 Astra', 'openai', 'openai/gpt-6.2-astra', true, 3),
  ('model-04', 'GPT-5.5', 'openai', 'openai/gpt-5.5', true, 4),
  ('model-05', 'Gemini 3.1 Pro', 'google', 'google/gemini-3.1-pro-preview', true, 5),
  ('model-06', 'Gemini 3.5 Flash', 'google', 'google/gemini-3.5-flash', true, 6),
  ('model-07', 'Gemini 4 Neon', 'google', 'google/gemini-4-neon', true, 7);

CREATE TABLE public.admin_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid NOT NULL,
  target_user_id uuid,
  action text NOT NULL,
  resource_type text NOT NULL,
  resource_id text,
  reason text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT admin_audit_logs_action_check CHECK (char_length(btrim(action)) BETWEEN 1 AND 100),
  CONSTRAINT admin_audit_logs_resource_check CHECK (char_length(btrim(resource_type)) BETWEEN 1 AND 100)
);
GRANT SELECT, INSERT ON public.admin_audit_logs TO authenticated;
GRANT ALL ON public.admin_audit_logs TO service_role;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Super Admins read Admin audit history" ON public.admin_audit_logs FOR SELECT TO authenticated USING (public.is_super_admin());
CREATE POLICY "Super Admins append own Admin audit actions" ON public.admin_audit_logs FOR INSERT TO authenticated WITH CHECK (public.is_super_admin() AND actor_user_id = (SELECT auth.uid()));

CREATE INDEX chat_message_transactions_user_date_idx ON public.chat_message_transactions (user_id, usage_date DESC);
CREATE INDEX premium_coin_trials_active_lookup_idx ON public.premium_coin_trials (user_id, expires_at DESC);
CREATE INDEX admin_audit_logs_created_idx ON public.admin_audit_logs (created_at DESC);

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
  v_premium := v_premium OR v_trial_expires_at IS NOT NULL;

  INSERT INTO public.chat_message_daily_usage (user_id, usage_date) VALUES (_user_id, v_today)
    ON CONFLICT (user_id, usage_date) DO NOTHING;
  SELECT messages_used, credits_used INTO v_messages, v_credits FROM public.chat_message_daily_usage
    WHERE user_id = _user_id AND usage_date = v_today;

  v_reset_at := ((v_today + 1)::timestamp AT TIME ZONE 'Asia/Dhaka');
  v_plan_label := CASE
    WHEN v_trial_expires_at IS NOT NULL AND (v_plan_type IS NULL OR v_trial_expires_at > now()) THEN 'COIN PREMIUM TRIAL'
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
    'plan_type', CASE WHEN v_premium THEN COALESCE(v_plan_type, CASE WHEN v_trial_expires_at IS NOT NULL THEN 'coin_trial' ELSE NULL END) ELSE NULL END,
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
REVOKE ALL ON FUNCTION public.get_ai_message_credit_status(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_ai_message_credit_status(uuid) TO service_role;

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
REVOKE ALL ON FUNCTION public.consume_ai_message_credit(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_ai_message_credit(uuid, uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.redeem_coin_premium_trial(_request_id uuid, _coins integer)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_duration integer;
  v_balance integer;
  v_trial public.premium_coin_trials%ROWTYPE;
  v_tx_id uuid;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'login_required'; END IF;
  IF _request_id IS NULL OR _coins NOT IN (500, 1000) THEN RAISE EXCEPTION 'invalid_trial_package'; END IF;
  v_duration := CASE _coins WHEN 500 THEN 30 WHEN 1000 THEN 60 END;

  SELECT * INTO v_trial FROM public.premium_coin_trials WHERE user_id = v_user_id AND request_id = _request_id;
  IF FOUND THEN RETURN jsonb_build_object('redeemed', false, 'duplicate', true, 'trial_id', v_trial.id, 'expires_at', v_trial.expires_at, 'coins_spent', v_trial.coins_spent); END IF;

  INSERT INTO public.coin_wallets (user_id) VALUES (v_user_id) ON CONFLICT (user_id) DO NOTHING;
  SELECT balance INTO v_balance FROM public.coin_wallets WHERE user_id = v_user_id FOR UPDATE;
  SELECT * INTO v_trial FROM public.premium_coin_trials WHERE user_id = v_user_id AND request_id = _request_id;
  IF FOUND THEN RETURN jsonb_build_object('redeemed', false, 'duplicate', true, 'trial_id', v_trial.id, 'expires_at', v_trial.expires_at, 'coins_spent', v_trial.coins_spent); END IF;
  IF v_balance < _coins THEN RAISE EXCEPTION 'insufficient_coin_balance'; END IF;

  INSERT INTO public.coin_transactions (user_id, amount, reason, transaction_type, source_user_id, event_key)
    VALUES (v_user_id, -_coins, 'Premium trial redemption', 'premium_trial', NULL, 'premium_trial:' || _request_id::text)
    ON CONFLICT (user_id, event_key) DO NOTHING RETURNING id INTO v_tx_id;
  IF v_tx_id IS NULL THEN RAISE EXCEPTION 'duplicate_trial_transaction'; END IF;

  UPDATE public.coin_wallets SET balance = balance - _coins, updated_at = now() WHERE user_id = v_user_id;
  INSERT INTO public.premium_coin_trials (user_id, request_id, coins_spent, duration_minutes, started_at, expires_at)
    VALUES (v_user_id, _request_id, _coins, v_duration, now(), now() + make_interval(mins => v_duration))
    RETURNING * INTO v_trial;
  INSERT INTO public.notifications (user_id, title, body, created_by)
    VALUES (v_user_id, 'Premium Trial চালু হয়েছে', v_duration || ' মিনিটের Premium সুবিধা শুরু হয়েছে।', v_user_id);
  RETURN jsonb_build_object('redeemed', true, 'duplicate', false, 'trial_id', v_trial.id, 'expires_at', v_trial.expires_at, 'coins_spent', _coins, 'balance', v_balance - _coins);
END;
$function$;
REVOKE ALL ON FUNCTION public.redeem_coin_premium_trial(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.redeem_coin_premium_trial(uuid, integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_search_user_profiles(_query text, _limit integer, _offset integer)
RETURNS TABLE(id uuid, email text, full_name text, ssc_batch text, phone text, created_at timestamptz, last_sign_in_at timestamptz, coin_balance integer, premium_status text, is_suspended boolean, total_count bigint)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_query text := btrim(COALESCE(_query, ''));
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'not authorized'; END IF;
  IF _limit IS NULL OR _limit < 1 OR _limit > 100 OR _offset IS NULL OR _offset < 0 THEN RAISE EXCEPTION 'invalid_pagination'; END IF;
  RETURN QUERY
    SELECT u.id, u.email::text, p.full_name, p.ssc_batch, p.phone, u.created_at, u.last_sign_in_at,
      COALESCE(w.balance, 0)::integer,
      CASE WHEN EXISTS (SELECT 1 FROM public.subscriptions s WHERE s.user_id = u.id AND s.status = 'active' AND s.expires_at > now())
        OR EXISTS (SELECT 1 FROM public.premium_coin_trials t WHERE t.user_id = u.id AND t.expires_at > now()) THEN 'active' ELSE 'inactive' END,
      COALESCE(u.banned_until > now(), false), count(*) OVER ()
    FROM auth.users u
    LEFT JOIN public.profiles p ON p.user_id = u.id
    LEFT JOIN public.coin_wallets w ON w.user_id = u.id
    WHERE v_query = '' OR u.email ILIKE '%' || v_query || '%' OR u.id::text ILIKE '%' || v_query || '%'
      OR p.full_name ILIKE '%' || v_query || '%' OR p.ssc_batch ILIKE '%' || v_query || '%' OR p.phone ILIKE '%' || v_query || '%'
    ORDER BY u.created_at DESC OFFSET _offset LIMIT _limit;
END;
$function$;
REVOKE ALL ON FUNCTION public.admin_search_user_profiles(text, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_search_user_profiles(text, integer, integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_get_user_details(_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_result jsonb;
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'not authorized'; END IF;
  IF _user_id IS NULL THEN RAISE EXCEPTION 'user_required'; END IF;
  SELECT jsonb_build_object(
    'user_id', u.id, 'email', u.email, 'email_confirmed', u.email_confirmed_at IS NOT NULL,
    'created_at', u.created_at, 'last_sign_in_at', u.last_sign_in_at,
    'is_suspended', COALESCE(u.banned_until > now(), false), 'banned_until', u.banned_until,
    'profile', jsonb_build_object('full_name', p.full_name, 'ssc_batch', p.ssc_batch, 'phone', p.phone, 'avatar_url', p.avatar_url),
    'coin_balance', COALESCE(w.balance, 0),
    'roles', COALESCE((SELECT jsonb_agg(r.role::text ORDER BY r.role::text) FROM public.user_roles r WHERE r.user_id = u.id), '[]'::jsonb),
    'premium', EXISTS (SELECT 1 FROM public.subscriptions s WHERE s.user_id = u.id AND s.status = 'active' AND s.expires_at > now())
      OR EXISTS (SELECT 1 FROM public.premium_coin_trials t WHERE t.user_id = u.id AND t.expires_at > now()),
    'recent_coin_transactions', COALESCE((SELECT jsonb_agg(jsonb_build_object('amount', c.amount, 'reason', c.reason, 'type', c.transaction_type, 'created_at', c.created_at) ORDER BY c.created_at DESC)
      FROM (SELECT * FROM public.coin_transactions WHERE user_id = u.id ORDER BY created_at DESC LIMIT 10) c), '[]'::jsonb),
    'recent_premium_trials', COALESCE((SELECT jsonb_agg(jsonb_build_object('coins_spent', t.coins_spent, 'duration_minutes', t.duration_minutes, 'started_at', t.started_at, 'expires_at', t.expires_at) ORDER BY t.started_at DESC)
      FROM (SELECT * FROM public.premium_coin_trials WHERE user_id = u.id ORDER BY started_at DESC LIMIT 10) t), '[]'::jsonb)
  ) INTO v_result
  FROM auth.users u
  LEFT JOIN public.profiles p ON p.user_id = u.id
  LEFT JOIN public.coin_wallets w ON w.user_id = u.id
  WHERE u.id = _user_id;
  IF v_result IS NULL THEN RAISE EXCEPTION 'user_not_found'; END IF;
  RETURN v_result;
END;
$function$;
REVOKE ALL ON FUNCTION public.admin_get_user_details(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_get_user_details(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_list_audit_logs(_limit integer, _offset integer)
RETURNS TABLE(id uuid, actor_user_id uuid, target_user_id uuid, action text, resource_type text, resource_id text, reason text, details jsonb, created_at timestamptz)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'not authorized'; END IF;
  IF _limit IS NULL OR _limit < 1 OR _limit > 100 OR _offset IS NULL OR _offset < 0 THEN RAISE EXCEPTION 'invalid_pagination'; END IF;
  RETURN QUERY SELECT l.id, l.actor_user_id, l.target_user_id, l.action, l.resource_type, l.resource_id, l.reason, l.details, l.created_at
    FROM public.admin_audit_logs l ORDER BY l.created_at DESC OFFSET _offset LIMIT _limit;
END;
$function$;
REVOKE ALL ON FUNCTION public.admin_list_audit_logs(integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_audit_logs(integer, integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_send_coins(_target_user_id uuid, _amount integer, _reason text, _request_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_admin_id uuid := auth.uid();
  v_reason text := btrim(COALESCE(_reason, ''));
  v_event_key text;
  v_transaction_id uuid;
  v_balance integer;
BEGIN
  IF v_admin_id IS NULL OR NOT public.is_super_admin() THEN RAISE EXCEPTION 'Super Admin access required'; END IF;
  IF _target_user_id IS NULL OR _request_id IS NULL THEN RAISE EXCEPTION 'Target account and request id are required'; END IF;
  IF _amount IS NULL OR _amount < 1 OR _amount > 1000000 THEN RAISE EXCEPTION 'Coin amount must be between 1 and 1000000'; END IF;
  IF char_length(v_reason) < 1 OR char_length(v_reason) > 200 THEN RAISE EXCEPTION 'Reason must be between 1 and 200 characters'; END IF;
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = _target_user_id) THEN RAISE EXCEPTION 'Target account does not exist'; END IF;

  INSERT INTO public.coin_wallets (user_id) VALUES (_target_user_id) ON CONFLICT (user_id) DO NOTHING;
  v_event_key := 'admin:' || v_admin_id::text || ':' || _request_id::text;
  INSERT INTO public.coin_transactions (user_id, amount, reason, transaction_type, source_user_id, event_key)
    VALUES (_target_user_id, _amount, 'Admin: ' || v_reason, 'admin_grant', v_admin_id, v_event_key)
    ON CONFLICT (user_id, event_key) DO NOTHING RETURNING id INTO v_transaction_id;

  IF v_transaction_id IS NOT NULL THEN
    UPDATE public.coin_wallets SET balance = balance + _amount, updated_at = now() WHERE user_id = _target_user_id;
    INSERT INTO public.notifications (user_id, title, body, created_by)
      VALUES (_target_user_id, 'SSC Coin যোগ হয়েছে', _amount || ' Coins যোগ করা হয়েছে। কারণ: ' || v_reason, v_admin_id);
    INSERT INTO public.admin_audit_logs (actor_user_id, target_user_id, action, resource_type, resource_id, reason, details)
      VALUES (v_admin_id, _target_user_id, 'coin.grant', 'user', _target_user_id::text, v_reason,
        jsonb_build_object('amount', _amount, 'request_id', _request_id, 'transaction_id', v_transaction_id));
  END IF;
  SELECT balance INTO v_balance FROM public.coin_wallets WHERE user_id = _target_user_id;
  RETURN jsonb_build_object('granted', v_transaction_id IS NOT NULL, 'balance', v_balance);
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_review_subscription(_subscription_id uuid, _decision text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_status text;
  v_days integer;
  v_admin_id uuid := auth.uid();
  v_user_id uuid;
  v_plan_type text;
BEGIN
  IF v_admin_id IS NULL OR NOT public.is_super_admin() THEN RAISE EXCEPTION 'not authorized'; END IF;
  IF _decision NOT IN ('approve', 'reject') THEN RAISE EXCEPTION 'invalid_decision'; END IF;
  SELECT status, user_id, plan_type INTO v_status, v_user_id, v_plan_type FROM public.subscriptions WHERE id = _subscription_id FOR UPDATE;
  IF NOT FOUND OR v_status <> 'pending' THEN RAISE EXCEPTION 'pending_subscription_not_found'; END IF;
  IF _decision = 'reject' THEN
    UPDATE public.subscriptions SET status = 'rejected' WHERE id = _subscription_id;
    INSERT INTO public.admin_audit_logs (actor_user_id, target_user_id, action, resource_type, resource_id, reason, details)
      VALUES (v_admin_id, v_user_id, 'payment.reject', 'subscription', _subscription_id::text, 'Admin rejected payment request', jsonb_build_object('decision', _decision));
    INSERT INTO public.notifications (user_id, title, body, created_by) VALUES (v_user_id, 'পেমেন্ট অনুরোধ প্রত্যাখ্যাত', 'Premium অনুরোধটি অনুমোদিত হয়নি। বিস্তারিত জানতে Support-এ যোগাযোগ করো।', v_admin_id);
    RETURN true;
  END IF;
  v_days := CASE v_plan_type WHEN 'monthly' THEN 30 WHEN 'three_month' THEN 90 WHEN '3_month' THEN 90 WHEN 'halfYearly' THEN 182 WHEN 'yearly' THEN 365 WHEN 'lifetime' THEN 36500 ELSE NULL END;
  IF v_days IS NULL THEN RAISE EXCEPTION 'unsupported_subscription_duration'; END IF;
  UPDATE public.subscriptions SET status = 'active', expires_at = now() + make_interval(days => v_days) WHERE id = _subscription_id;
  INSERT INTO public.admin_audit_logs (actor_user_id, target_user_id, action, resource_type, resource_id, reason, details)
    VALUES (v_admin_id, v_user_id, 'payment.approve', 'subscription', _subscription_id::text, 'Admin approved payment request', jsonb_build_object('decision', _decision, 'plan_type', v_plan_type, 'days', v_days));
  INSERT INTO public.notifications (user_id, title, body, created_by) VALUES (v_user_id, 'Premium চালু হয়েছে', 'তোমার Premium পেমেন্ট Admin যাচাই করে অনুমোদন করেছেন।', v_admin_id);
  RETURN true;
END;
$function$;