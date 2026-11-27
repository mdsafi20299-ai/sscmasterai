CREATE TABLE public.coin_wallets (
  user_id uuid PRIMARY KEY,
  balance integer NOT NULL DEFAULT 0,
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT coin_wallets_balance_nonnegative CHECK (balance >= 0)
);
GRANT SELECT ON public.coin_wallets TO authenticated;
GRANT ALL ON public.coin_wallets TO service_role;
ALTER TABLE public.coin_wallets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own coin wallet" ON public.coin_wallets
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE TABLE public.coin_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  amount integer NOT NULL,
  reason text NOT NULL,
  transaction_type text NOT NULL,
  source_user_id uuid,
  event_key text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT coin_transactions_positive_amount CHECK (amount > 0),
  CONSTRAINT coin_transactions_type_valid CHECK (transaction_type IN ('daily_reward', 'study_reward', 'admin_grant')),
  CONSTRAINT coin_transactions_user_event_unique UNIQUE (user_id, event_key)
);
GRANT SELECT ON public.coin_transactions TO authenticated;
GRANT ALL ON public.coin_transactions TO service_role;
ALTER TABLE public.coin_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own coin transactions" ON public.coin_transactions
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE INDEX coin_transactions_user_history_idx ON public.coin_transactions (user_id, created_at DESC);

CREATE TABLE public.study_coin_progress (
  user_id uuid PRIMARY KEY,
  carried_seconds integer NOT NULL DEFAULT 0,
  total_hours_awarded integer NOT NULL DEFAULT 0,
  is_running boolean NOT NULL DEFAULT false,
  last_heartbeat timestamp with time zone,
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT study_coin_progress_seconds_valid CHECK (carried_seconds >= 0 AND carried_seconds < 3600),
  CONSTRAINT study_coin_progress_hours_nonnegative CHECK (total_hours_awarded >= 0),
  CONSTRAINT study_coin_progress_running_state CHECK ((is_running AND last_heartbeat IS NOT NULL) OR (NOT is_running AND last_heartbeat IS NULL))
);
GRANT SELECT ON public.study_coin_progress TO authenticated;
GRANT ALL ON public.study_coin_progress TO service_role;
ALTER TABLE public.study_coin_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own study coin progress" ON public.study_coin_progress
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION public.apply_study_coin_progress(_user_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_progress public.study_coin_progress%ROWTYPE;
  v_elapsed integer;
  v_total_seconds integer;
  v_hours integer;
  v_awarded_total integer;
  v_amount integer;
BEGIN
  SELECT * INTO v_progress
  FROM public.study_coin_progress
  WHERE user_id = _user_id
  FOR UPDATE;

  IF NOT FOUND OR NOT v_progress.is_running OR v_progress.last_heartbeat IS NULL THEN
    RETURN 0;
  END IF;

  v_elapsed := LEAST(90, GREATEST(0, FLOOR(EXTRACT(EPOCH FROM (now() - v_progress.last_heartbeat)))::integer));
  IF v_elapsed <= 0 THEN
    RETURN 0;
  END IF;

  v_total_seconds := v_progress.carried_seconds + v_elapsed;
  v_hours := FLOOR(v_total_seconds / 3600.0)::integer;
  UPDATE public.study_coin_progress
  SET carried_seconds = v_total_seconds % 3600,
      total_hours_awarded = total_hours_awarded + v_hours,
      last_heartbeat = now(),
      updated_at = now()
  WHERE user_id = _user_id
  RETURNING total_hours_awarded INTO v_awarded_total;

  IF v_hours > 0 THEN
    v_amount := v_hours * 50;
    INSERT INTO public.coin_wallets (user_id) VALUES (_user_id)
    ON CONFLICT (user_id) DO NOTHING;
    UPDATE public.coin_wallets
    SET balance = balance + v_amount, updated_at = now()
    WHERE user_id = _user_id;
    INSERT INTO public.coin_transactions (user_id, amount, reason, transaction_type, event_key)
    VALUES (_user_id, v_amount, 'Study Session (' || v_hours || ' hour)', 'study_reward', 'study-hours:' || v_awarded_total);
    INSERT INTO public.notifications (user_id, title, body, created_by)
    VALUES (_user_id, 'SSC Coin যোগ হয়েছে', v_amount || ' Coins পড়ার সময় পূর্ণ করার জন্য যোগ হয়েছে।', _user_id);
  END IF;

  RETURN v_hours * 50;
END;
$$;

CREATE OR REPLACE FUNCTION public.start_study_coin_timer()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  INSERT INTO public.study_coin_progress AS progress (user_id, is_running, last_heartbeat)
  VALUES (v_user_id, true, now())
  ON CONFLICT (user_id) DO UPDATE
    SET is_running = true,
        last_heartbeat = CASE WHEN progress.is_running THEN progress.last_heartbeat ELSE now() END,
        updated_at = now();
  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.record_study_coin_heartbeat()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  RETURN public.apply_study_coin_progress(v_user_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.pause_study_coin_timer()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_awarded integer;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  v_awarded := public.apply_study_coin_progress(v_user_id);
  UPDATE public.study_coin_progress
  SET is_running = false, last_heartbeat = NULL, updated_at = now()
  WHERE user_id = v_user_id;
  RETURN v_awarded;
END;
$$;

CREATE OR REPLACE FUNCTION public.claim_daily_coin_reward()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_reward_date date;
  v_transaction_id uuid;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  v_reward_date := timezone('Asia/Dhaka', now())::date;
  INSERT INTO public.coin_wallets (user_id) VALUES (v_user_id)
  ON CONFLICT (user_id) DO NOTHING;
  INSERT INTO public.coin_transactions (user_id, amount, reason, transaction_type, event_key)
  VALUES (v_user_id, 10, 'Daily Login', 'daily_reward', 'daily:' || v_reward_date::text)
  ON CONFLICT (user_id, event_key) DO NOTHING
  RETURNING id INTO v_transaction_id;
  IF v_transaction_id IS NULL THEN
    RETURN false;
  END IF;
  UPDATE public.coin_wallets SET balance = balance + 10, updated_at = now() WHERE user_id = v_user_id;
  INSERT INTO public.notifications (user_id, title, body, created_by)
  VALUES (v_user_id, 'SSC Coin যোগ হয়েছে', 'Daily login-এর জন্য 10 Coins পেয়েছ।', v_user_id);
  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_list_coin_wallets()
RETURNS TABLE (user_id uuid, email text, full_name text, balance integer, updated_at timestamp with time zone)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'Super Admin access required';
  END IF;
  RETURN QUERY
  SELECT u.id, u.email::text, p.full_name, COALESCE(w.balance, 0)::integer, w.updated_at
  FROM auth.users AS u
  LEFT JOIN public.profiles AS p ON p.user_id = u.id
  LEFT JOIN public.coin_wallets AS w ON w.user_id = u.id
  ORDER BY u.created_at DESC
  LIMIT 500;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_send_coins(_target_user_id uuid, _amount integer, _reason text, _request_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id uuid := auth.uid();
  v_reason text := btrim(COALESCE(_reason, ''));
  v_event_key text;
  v_transaction_id uuid;
  v_balance integer;
BEGIN
  IF v_admin_id IS NULL OR NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'Super Admin access required';
  END IF;
  IF _target_user_id IS NULL OR _request_id IS NULL THEN
    RAISE EXCEPTION 'Target account and request id are required';
  END IF;
  IF _amount IS NULL OR _amount < 1 OR _amount > 1000000 THEN
    RAISE EXCEPTION 'Coin amount must be between 1 and 1000000';
  END IF;
  IF char_length(v_reason) < 1 OR char_length(v_reason) > 200 THEN
    RAISE EXCEPTION 'Reason must be between 1 and 200 characters';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = _target_user_id) THEN
    RAISE EXCEPTION 'Target account does not exist';
  END IF;

  INSERT INTO public.coin_wallets (user_id) VALUES (_target_user_id)
  ON CONFLICT (user_id) DO NOTHING;
  v_event_key := 'admin:' || v_admin_id::text || ':' || _request_id::text;
  INSERT INTO public.coin_transactions (user_id, amount, reason, transaction_type, source_user_id, event_key)
  VALUES (_target_user_id, _amount, 'Admin: ' || v_reason, 'admin_grant', v_admin_id, v_event_key)
  ON CONFLICT (user_id, event_key) DO NOTHING
  RETURNING id INTO v_transaction_id;

  IF v_transaction_id IS NOT NULL THEN
    UPDATE public.coin_wallets SET balance = balance + _amount, updated_at = now() WHERE user_id = _target_user_id;
    INSERT INTO public.notifications (user_id, title, body, created_by)
    VALUES (_target_user_id, 'SSC Coin যোগ হয়েছে', _amount || ' Coins যোগ করা হয়েছে। কারণ: ' || v_reason, v_admin_id);
  END IF;
  SELECT balance INTO v_balance FROM public.coin_wallets WHERE user_id = _target_user_id;
  RETURN jsonb_build_object('granted', v_transaction_id IS NOT NULL, 'balance', v_balance);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.apply_study_coin_progress(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.start_study_coin_timer() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_study_coin_timer() TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.record_study_coin_heartbeat() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_study_coin_heartbeat() TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.pause_study_coin_timer() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.pause_study_coin_timer() TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.claim_daily_coin_reward() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_daily_coin_reward() TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.admin_list_coin_wallets() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_coin_wallets() TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.admin_send_coins(uuid, integer, text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_send_coins(uuid, integer, text, uuid) TO authenticated, service_role;