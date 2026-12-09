REVOKE ALL ON TABLE public.credit_coin_price_change_requests FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.credit_coin_price_change_requests TO authenticated;
GRANT ALL ON TABLE public.credit_coin_price_change_requests TO service_role;