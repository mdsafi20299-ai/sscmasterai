ALTER TABLE public.ai_credit_transactions
  ADD COLUMN refunded_at timestamptz;

COMMENT ON COLUMN public.ai_credit_transactions.refunded_at IS
  'Set when a failed chat charge is refunded or a zero-charge request is settled; changed only by the service-role refund procedure.';

CREATE OR REPLACE FUNCTION public.refund_failed_ai_message_credit(_user_id uuid, _request_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_tx public.ai_credit_transactions%ROWTYPE;
BEGIN
  IF COALESCE(auth.role(), '') <> 'service_role' THEN
    RAISE EXCEPTION 'service_role_required';
  END IF;
  IF _user_id IS NULL OR _request_id IS NULL THEN
    RAISE EXCEPTION 'user_and_request_required';
  END IF;

  SELECT * INTO v_tx
  FROM public.ai_credit_transactions
  WHERE user_id = _user_id
    AND request_id = _request_id
    AND transaction_type = 'chat_message'
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'refunded', false,
      'reason', 'transaction_not_found',
      'credit_status', public.get_ai_message_credit_status(_user_id)
    );
  END IF;

  IF v_tx.refunded_at IS NOT NULL THEN
    RETURN jsonb_build_object(
      'refunded', false,
      'reason', 'already_refunded',
      'credit_status', public.get_ai_message_credit_status(_user_id)
    );
  END IF;

  IF v_tx.premium_at_send OR (v_tx.funding_source = 'purchased' AND v_tx.charged_credits <= 0) THEN
    UPDATE public.ai_credit_transactions SET refunded_at = now() WHERE id = v_tx.id;
    RETURN jsonb_build_object(
      'refunded', false,
      'reason', 'no_charge',
      'credit_status', public.get_ai_message_credit_status(_user_id)
    );
  END IF;

  IF v_tx.funding_source = 'daily' THEN
    UPDATE public.ai_credit_daily_usage
    SET messages_used = GREATEST(messages_used - 1, 0),
        credits_used = GREATEST(credits_used - v_tx.charged_credits, 0),
        updated_at = now()
    WHERE user_id = _user_id AND usage_date = v_tx.usage_date;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'daily_credit_usage_not_found';
    END IF;
  ELSIF v_tx.funding_source = 'purchased' THEN
    INSERT INTO public.purchased_credit_wallets(user_id, balance)
    VALUES (_user_id, v_tx.charged_credits)
    ON CONFLICT (user_id) DO UPDATE
      SET balance = public.purchased_credit_wallets.balance + EXCLUDED.balance,
          updated_at = now();
  ELSE
    RAISE EXCEPTION 'invalid_credit_funding_source';
  END IF;

  UPDATE public.ai_credit_transactions SET refunded_at = now() WHERE id = v_tx.id;

  RETURN jsonb_build_object(
    'refunded', true,
    'credit_status', public.get_ai_message_credit_status(_user_id)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.refund_failed_ai_message_credit(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.refund_failed_ai_message_credit(uuid, uuid) TO service_role;