ALTER TABLE public.coin_transactions
  ADD CONSTRAINT coin_transactions_type_valid_trial
  CHECK (transaction_type = ANY (ARRAY['daily_reward'::text, 'study_reward'::text, 'admin_grant'::text, 'premium_trial'::text])) NOT VALID;
ALTER TABLE public.coin_transactions VALIDATE CONSTRAINT coin_transactions_type_valid_trial;
ALTER TABLE public.coin_transactions DROP CONSTRAINT coin_transactions_type_valid;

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
  IF EXISTS (SELECT 1 FROM public.subscriptions WHERE user_id = v_user_id AND status = 'active' AND expires_at > now())
    OR EXISTS (SELECT 1 FROM public.premium_coin_trials WHERE user_id = v_user_id AND expires_at > now()) THEN
    RAISE EXCEPTION 'premium_already_active';
  END IF;

  INSERT INTO public.coin_transactions (user_id, amount, reason, transaction_type, source_user_id, event_key)
    VALUES (v_user_id, _coins, 'Premium trial redemption', 'premium_trial', NULL, 'premium_trial:' || _request_id::text)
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