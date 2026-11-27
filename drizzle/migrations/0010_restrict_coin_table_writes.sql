REVOKE ALL ON TABLE public.coin_wallets, public.coin_transactions, public.study_coin_progress FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.coin_wallets, public.coin_transactions, public.study_coin_progress TO authenticated;
GRANT ALL ON TABLE public.coin_wallets, public.coin_transactions, public.study_coin_progress TO service_role;