CREATE TABLE public.purchased_credit_wallets (user_id uuid PRIMARY KEY, balance integer NOT NULL DEFAULT 0 CHECK(balance >= 0), updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.purchased_credit_wallets TO authenticated;
GRANT ALL ON public.purchased_credit_wallets TO service_role;
ALTER TABLE public.purchased_credit_wallets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own purchased credits" ON public.purchased_credit_wallets FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE TABLE public.coin_credit_purchases (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, request_id uuid NOT NULL, credits integer NOT NULL CHECK(credits IN (10,20,50,100,120,150,200)), coins_spent integer NOT NULL CHECK(coins_spent=credits*10), created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(user_id,request_id));
GRANT SELECT ON public.coin_credit_purchases TO authenticated;
GRANT ALL ON public.coin_credit_purchases TO service_role;
ALTER TABLE public.coin_credit_purchases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own credit purchases" ON public.coin_credit_purchases FOR SELECT TO authenticated USING(user_id=auth.uid());
ALTER TABLE public.ai_credit_transactions ADD COLUMN funding_source text NOT NULL DEFAULT 'daily' CHECK(funding_source IN ('daily','purchased'));
CREATE OR REPLACE FUNCTION public.redeem_coin_credits(_request_id uuid, _credits integer) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE u uuid:=auth.uid(); b integer; p public.coin_credit_purchases%ROWTYPE; c integer; w integer;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'login_required'; END IF;
 IF _request_id IS NULL OR _credits IS NULL OR _credits NOT IN (10,20,50,100,120,150,200) THEN RAISE EXCEPTION 'invalid_credit_package'; END IF;
 c:=_credits*10;
 INSERT INTO public.coin_wallets(user_id) VALUES(u) ON CONFLICT(user_id) DO NOTHING;
 SELECT balance INTO b FROM public.coin_wallets WHERE user_id=u FOR UPDATE;
 SELECT * INTO p FROM public.coin_credit_purchases WHERE user_id=u AND request_id=_request_id;
 IF FOUND THEN
  IF p.credits<>_credits THEN RAISE EXCEPTION 'request_package_mismatch'; END IF;
  SELECT balance INTO w FROM public.purchased_credit_wallets WHERE user_id=u;
  RETURN jsonb_build_object('redeemed',true,'duplicate',true,'credits',p.credits,'coins_spent',p.coins_spent,'coin_balance',b,'credit_balance',w);
 END IF;
 IF b<c THEN RAISE EXCEPTION 'insufficient_coin_balance'; END IF;
 INSERT INTO public.purchased_credit_wallets(user_id) VALUES(u) ON CONFLICT(user_id) DO NOTHING;
 UPDATE public.coin_wallets SET balance=balance-c,updated_at=now() WHERE user_id=u;
 UPDATE public.purchased_credit_wallets SET balance=balance+_credits,updated_at=now() WHERE user_id=u RETURNING balance INTO w;
 INSERT INTO public.coin_credit_purchases(user_id,request_id,credits,coins_spent) VALUES(u,_request_id,_credits,c);
 INSERT INTO public.coin_transactions(user_id,amount,reason,transaction_type,event_key) VALUES(u,-c,'AI credit purchase: '||_credits||' credits','credit_purchase','credit_purchase:'||_request_id::text);
 RETURN jsonb_build_object('redeemed',true,'duplicate',false,'credits',_credits,'coins_spent',c,'coin_balance',b-c,'credit_balance',w);
END; $$;
REVOKE ALL ON FUNCTION public.redeem_coin_credits(uuid,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.redeem_coin_credits(uuid,integer) TO authenticated;
CREATE OR REPLACE FUNCTION public.consume_ai_message_credit(_user_id uuid,_request_id uuid,_is_voice boolean,_voice_session_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE d date:=(now() AT TIME ZONE 'Asia/Dhaka')::date; m integer; c integer; charge integer:=0; w integer; s jsonb; funding text:='daily'; v text;
BEGIN
 IF COALESCE(auth.role(),'')<>'service_role' THEN RAISE EXCEPTION 'service_role_required'; END IF;
 IF _user_id IS NULL OR _request_id IS NULL THEN RAISE EXCEPTION 'user_and_request_required'; END IF;
 INSERT INTO public.ai_credit_daily_usage(user_id,usage_date) VALUES(_user_id,d) ON CONFLICT DO NOTHING;
 SELECT messages_used,credits_used INTO m,c FROM public.ai_credit_daily_usage WHERE user_id=_user_id AND usage_date=d FOR UPDATE;
 IF EXISTS(SELECT 1 FROM public.ai_credit_transactions WHERE user_id=_user_id AND request_id=_request_id) THEN RETURN public.get_ai_message_credit_status(_user_id)||jsonb_build_object('allowed',false,'error','duplicate_request'); END IF;
 s:=public.get_ai_message_credit_status(_user_id);
 IF COALESCE(_is_voice,false) THEN
  SELECT status INTO v FROM public.ai_voice_sessions WHERE id=_voice_session_id AND user_id=_user_id FOR UPDATE;
  IF v IS DISTINCT FROM 'active' THEN RETURN s||jsonb_build_object('allowed',false,'error','voice_session_invalid'); END IF;
 ELSE
  IF NOT (s->>'premium')::boolean AND (s->>'message_billing_enabled')::boolean THEN charge:=(s->>'credits_per_message')::integer; END IF;
  IF NOT (s->>'premium')::boolean AND (m>=10 OR c+charge>100) THEN
   INSERT INTO public.purchased_credit_wallets(user_id) VALUES(_user_id) ON CONFLICT DO NOTHING;
   SELECT balance INTO w FROM public.purchased_credit_wallets WHERE user_id=_user_id FOR UPDATE;
   IF charge=0 AND m>=10 OR w<charge THEN RETURN s||jsonb_build_object('allowed',false,'error','insufficient_credits'); END IF;
   UPDATE public.purchased_credit_wallets SET balance=balance-charge,updated_at=now() WHERE user_id=_user_id;
   funding:='purchased';
  ELSIF NOT (s->>'premium')::boolean THEN
   UPDATE public.ai_credit_daily_usage SET messages_used=messages_used+1,credits_used=credits_used+charge,updated_at=now() WHERE user_id=_user_id AND usage_date=d;
  END IF;
 END IF;
 INSERT INTO public.ai_credit_transactions(user_id,request_id,usage_date,transaction_type,charged_credits,voice_session_id,premium_at_send,funding_source) VALUES(_user_id,_request_id,d,'chat_message',charge,_voice_session_id,(s->>'premium')::boolean,funding);
 SELECT balance INTO w FROM public.purchased_credit_wallets WHERE user_id=_user_id;
 RETURN public.get_ai_message_credit_status(_user_id)||jsonb_build_object('allowed',true,'error',NULL,'charged',charge,'purchased_remaining',COALESCE(w,0));
END; $$;
REVOKE ALL ON FUNCTION public.consume_ai_message_credit(uuid,uuid,boolean,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.consume_ai_message_credit(uuid,uuid,boolean,uuid) TO service_role;
CREATE OR REPLACE FUNCTION public.start_ai_voice_session(_user_id uuid,_session_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE d date:=(now() AT TIME ZONE 'Asia/Dhaka')::date; c integer; charge integer:=0; w integer; s jsonb; funding text:='daily'; existing public.ai_voice_sessions%ROWTYPE;
BEGIN
 IF COALESCE(auth.role(),'')<>'service_role' THEN RAISE EXCEPTION 'service_role_required'; END IF;
 IF _user_id IS NULL OR _session_id IS NULL THEN RAISE EXCEPTION 'user_and_session_required'; END IF;
 INSERT INTO public.ai_credit_daily_usage(user_id,usage_date) VALUES(_user_id,d) ON CONFLICT DO NOTHING;
 SELECT credits_used INTO c FROM public.ai_credit_daily_usage WHERE user_id=_user_id AND usage_date=d FOR UPDATE;
 s:=public.get_ai_message_credit_status(_user_id);
 SELECT * INTO existing FROM public.ai_voice_sessions WHERE id=_session_id FOR UPDATE;
 IF FOUND THEN
  IF existing.user_id<>_user_id THEN RETURN s||jsonb_build_object('allowed',false,'error','voice_session_invalid'); END IF;
  IF existing.status='active' THEN RETURN s||jsonb_build_object('allowed',true,'already_started',true,'session_id',_session_id,'charged',existing.charged_credits); END IF;
  RETURN s||jsonb_build_object('allowed',false,'error','voice_session_ended');
 END IF;
 IF NOT (s->>'premium')::boolean AND (s->>'voice_billing_enabled')::boolean THEN charge:=(s->>'voice_credits_per_session')::integer; END IF;
 IF c+charge>100 THEN
  INSERT INTO public.purchased_credit_wallets(user_id) VALUES(_user_id) ON CONFLICT DO NOTHING;
  SELECT balance INTO w FROM public.purchased_credit_wallets WHERE user_id=_user_id FOR UPDATE;
  IF w<charge THEN RETURN s||jsonb_build_object('allowed',false,'error','insufficient_credits'); END IF;
  UPDATE public.purchased_credit_wallets SET balance=balance-charge,updated_at=now() WHERE user_id=_user_id;
  funding:='purchased';
 ELSE
  UPDATE public.ai_credit_daily_usage SET credits_used=credits_used+charge,updated_at=now() WHERE user_id=_user_id AND usage_date=d;
 END IF;
 INSERT INTO public.ai_voice_sessions(id,user_id,usage_date,status,charged_credits,premium_at_start) VALUES(_session_id,_user_id,d,'active',charge,(s->>'premium')::boolean);
 INSERT INTO public.ai_credit_transactions(user_id,request_id,usage_date,transaction_type,charged_credits,voice_session_id,premium_at_send,funding_source) VALUES(_user_id,_session_id,d,'voice_session',charge,_session_id,(s->>'premium')::boolean,funding);
 SELECT balance INTO w FROM public.purchased_credit_wallets WHERE user_id=_user_id;
 RETURN public.get_ai_message_credit_status(_user_id)||jsonb_build_object('allowed',true,'already_started',false,'session_id',_session_id,'charged',charge,'purchased_remaining',COALESCE(w,0));
END; $$;
REVOKE ALL ON FUNCTION public.start_ai_voice_session(uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.start_ai_voice_session(uuid,uuid) TO service_role;
