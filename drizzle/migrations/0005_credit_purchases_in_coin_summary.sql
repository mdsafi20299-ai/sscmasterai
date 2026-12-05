DO $$ DECLARE definition text; BEGIN
 SELECT pg_get_functiondef('public.get_my_master_coin_summary()'::regprocedure) INTO definition;
 IF position('''premium_trial'',''master_coin_redemption'',''master_coin_refund''' in definition)=0 THEN RAISE EXCEPTION 'unexpected_coin_summary'; END IF;
 definition:=replace(definition,'''premium_trial'',''master_coin_redemption'',''master_coin_refund''','''premium_trial'',''master_coin_redemption'',''master_coin_refund'',''credit_purchase''');
 EXECUTE definition;
END $$;