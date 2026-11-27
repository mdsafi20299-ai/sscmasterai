REVOKE ALL ON TABLE public.skill_progress, public.skill_projects, public.student_reels, public.coin_wallets, public.coin_transactions, public.study_coin_progress FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.skill_progress, public.skill_projects, public.student_reels TO authenticated;
GRANT ALL ON TABLE public.skill_progress, public.skill_projects, public.student_reels TO service_role;
GRANT SELECT ON TABLE public.coin_wallets, public.coin_transactions, public.study_coin_progress TO authenticated;
GRANT ALL ON TABLE public.coin_wallets, public.coin_transactions, public.study_coin_progress TO service_role;