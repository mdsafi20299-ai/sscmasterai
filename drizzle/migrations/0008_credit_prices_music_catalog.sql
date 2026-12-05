-- Admin-configurable coin prices for every credit package
CREATE TABLE public.credit_coin_package_prices (
  credits integer PRIMARY KEY CHECK (credits IN (10,20,30,40,50,100,120,150,200)),
  coins integer NOT NULL CHECK (coins BETWEEN 1 AND 100000),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid
);
GRANT SELECT ON public.credit_coin_package_prices TO authenticated;
GRANT ALL ON public.credit_coin_package_prices TO service_role;
ALTER TABLE public.credit_coin_package_prices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users read credit coin prices" ON public.credit_coin_package_prices FOR SELECT TO authenticated USING (true);
INSERT INTO public.credit_coin_package_prices(credits,coins) VALUES (10,100),(20,200),(30,300),(40,400),(50,500),(100,1000),(120,1200),(150,1500),(200,2000);

ALTER TABLE public.coin_credit_purchases DROP CONSTRAINT coin_credit_purchases_credits_check;
ALTER TABLE public.coin_credit_purchases DROP CONSTRAINT coin_credit_purchases_check;
ALTER TABLE public.coin_credit_purchases ADD CONSTRAINT coin_credit_purchases_credits_check CHECK (credits IN (10,20,30,40,50,100,120,150,200));
ALTER TABLE public.coin_credit_purchases ADD CONSTRAINT coin_credit_purchases_coins_positive CHECK (coins_spent > 0);

CREATE OR REPLACE FUNCTION public.redeem_coin_credits(_request_id uuid, _credits integer)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE u uuid:=auth.uid(); b integer; p public.coin_credit_purchases%ROWTYPE; c integer; w integer;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'login_required'; END IF;
 IF _request_id IS NULL OR _credits IS NULL THEN RAISE EXCEPTION 'invalid_credit_package'; END IF;
 SELECT coins INTO c FROM public.credit_coin_package_prices WHERE credits=_credits;
 IF c IS NULL THEN RAISE EXCEPTION 'invalid_credit_package'; END IF;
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
 INSERT INTO public.coin_transactions(user_id,amount,reason,transaction_type,event_key) VALUES(u,c,'AI credit purchase: '||_credits||' credits','credit_purchase','credit_purchase:'||_request_id::text);
 RETURN jsonb_build_object('redeemed',true,'duplicate',false,'credits',_credits,'coins_spent',c,'coin_balance',b-c,'credit_balance',w);
END; $function$;

CREATE OR REPLACE FUNCTION public.admin_set_credit_coin_price(_credits integer, _coins integer)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE old_coins integer;
BEGIN
 IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'super_admin_required'; END IF;
 IF _coins IS NULL OR _coins < 1 OR _coins > 100000 THEN RAISE EXCEPTION 'invalid_coin_price'; END IF;
 SELECT coins INTO old_coins FROM public.credit_coin_package_prices WHERE credits=_credits FOR UPDATE;
 IF old_coins IS NULL THEN RAISE EXCEPTION 'invalid_credit_package'; END IF;
 UPDATE public.credit_coin_package_prices SET coins=_coins, updated_at=now(), updated_by=auth.uid() WHERE credits=_credits;
 INSERT INTO public.admin_audit_logs(actor_user_id, action, resource_type, resource_id, details)
 VALUES (auth.uid(), 'credit_coin_price_updated', 'credit_package', _credits::text, jsonb_build_object('old_coins',old_coins,'new_coins',_coins));
 RETURN jsonb_build_object('credits',_credits,'coins',_coins);
END; $function$;
REVOKE ALL ON FUNCTION public.admin_set_credit_coin_price(integer,integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_credit_coin_price(integer,integer) TO authenticated;

-- Metadata-only music catalog (no audio hosted); playable official embeds stay in music_songs
CREATE TABLE public.music_catalog_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  artist text NOT NULL CHECK (char_length(artist) BETWEEN 1 AND 160),
  album text,
  language text NOT NULL,
  country text NOT NULL,
  genre text,
  tags text[] NOT NULL DEFAULT '{}',
  popularity integer NOT NULL DEFAULT 50 CHECK (popularity BETWEEN 0 AND 100),
  sort_order integer NOT NULL DEFAULT 0,
  duration_seconds integer CHECK (duration_seconds IS NULL OR duration_seconds > 0),
  cover_url text CHECK (cover_url IS NULL OR cover_url ~ '^https://'),
  external_url text NOT NULL CHECK (external_url ~ '^https://(music\.youtube\.com|www\.youtube\.com|open\.spotify\.com)/'),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (title, artist)
);
CREATE INDEX music_catalog_entries_order_idx ON public.music_catalog_entries (popularity DESC, sort_order);
CREATE INDEX music_catalog_entries_language_idx ON public.music_catalog_entries (language);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.music_catalog_entries TO authenticated;
GRANT ALL ON public.music_catalog_entries TO service_role;
ALTER TABLE public.music_catalog_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users browse active catalog" ON public.music_catalog_entries FOR SELECT TO authenticated USING (is_active OR public.is_super_admin());
CREATE POLICY "Super Admins insert catalog" ON public.music_catalog_entries FOR INSERT TO authenticated WITH CHECK (public.is_super_admin());
CREATE POLICY "Super Admins update catalog" ON public.music_catalog_entries FOR UPDATE TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());
CREATE POLICY "Super Admins delete catalog" ON public.music_catalog_entries FOR DELETE TO authenticated USING (public.is_super_admin());