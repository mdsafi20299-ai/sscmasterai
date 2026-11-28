CREATE OR REPLACE FUNCTION public.redeem_master_coin_reward(_item_id uuid, _request_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_item public.master_coin_reward_catalog%ROWTYPE;
  v_redemption_id uuid;
  v_existing_status text;
  v_balance integer;
  v_event_key text := 'master-redeem:' || _request_id::text;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'login_required'; END IF;
  IF _item_id IS NULL OR _request_id IS NULL THEN RAISE EXCEPTION 'invalid_redemption'; END IF;
  SELECT id,status INTO v_redemption_id,v_existing_status FROM public.master_coin_redemptions WHERE user_id=v_user AND request_id=_request_id;
  IF v_redemption_id IS NOT NULL THEN RETURN jsonb_build_object('redeemed',false,'duplicate',true,'redemption_id',v_redemption_id,'status',v_existing_status); END IF;
  SELECT * INTO v_item FROM public.master_coin_reward_catalog WHERE id=_item_id AND enabled AND coin_cost IS NOT NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'reward_unavailable'; END IF;
  INSERT INTO public.coin_wallets(user_id) VALUES(v_user) ON CONFLICT(user_id) DO NOTHING;
  SELECT balance INTO v_balance FROM public.coin_wallets WHERE user_id=v_user FOR UPDATE;
  IF v_balance < v_item.coin_cost THEN RAISE EXCEPTION 'insufficient_coin_balance'; END IF;
  INSERT INTO public.master_coin_redemptions(user_id,catalog_item_id,request_id,title_snapshot,coin_cost)
    VALUES(v_user,_item_id,_request_id,v_item.title,v_item.coin_cost) ON CONFLICT(user_id,request_id) DO NOTHING RETURNING id INTO v_redemption_id;
  IF v_redemption_id IS NULL THEN
    SELECT id,status INTO v_redemption_id,v_existing_status FROM public.master_coin_redemptions WHERE user_id=v_user AND request_id=_request_id;
    RETURN jsonb_build_object('redeemed',false,'duplicate',true,'redemption_id',v_redemption_id,'status',v_existing_status);
  END IF;
  UPDATE public.coin_wallets SET balance=balance-v_item.coin_cost,updated_at=now() WHERE user_id=v_user RETURNING balance INTO v_balance;
  INSERT INTO public.coin_transactions(user_id,amount,reason,transaction_type,event_key)
    VALUES(v_user,v_item.coin_cost,'Reward redemption: ' || v_item.title,'master_coin_redemption',v_event_key);
  RETURN jsonb_build_object('redeemed',true,'duplicate',false,'redemption_id',v_redemption_id,'balance',v_balance,'status','pending');
END;
$function$;
REVOKE ALL ON FUNCTION public.redeem_master_coin_reward(uuid,uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.redeem_master_coin_reward(uuid,uuid) TO authenticated;