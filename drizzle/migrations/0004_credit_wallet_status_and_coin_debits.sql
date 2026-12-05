ALTER TABLE public.coin_transactions DROP CONSTRAINT coin_transactions_type_valid_trial;
ALTER TABLE public.coin_transactions ADD CONSTRAINT coin_transactions_type_valid_trial CHECK(transaction_type IN ('daily_reward','study_reward','admin_grant','premium_trial','credit_purchase'));
DO $$ DECLARE definition text; BEGIN
 SELECT pg_get_functiondef('public.redeem_coin_credits(uuid,integer)'::regprocedure) INTO definition;
 IF position('VALUES(u,-c,' in definition)=0 THEN RAISE EXCEPTION 'unexpected_redemption_definition'; END IF;
 definition:=replace(definition,'VALUES(u,-c,','VALUES(u,c,');
 EXECUTE definition;
END $$;
DO $$ DECLARE definition text; BEGIN
 SELECT pg_get_functiondef('public.get_ai_message_credit_status(uuid)'::regprocedure) INTO definition;
 IF position('''credits_used'', CASE WHEN v_premium' in definition)=0 THEN RAISE EXCEPTION 'unexpected_credit_status_definition'; END IF;
 definition:=replace(definition,'''credits_used'', CASE WHEN v_premium','''purchased_remaining'', COALESCE((SELECT balance FROM public.purchased_credit_wallets WHERE user_id = _user_id), 0),
    ''credits_used'', CASE WHEN v_premium');
 EXECUTE definition;
END $$;