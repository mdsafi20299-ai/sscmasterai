REVOKE ALL ON TABLE public.free_premium_trials FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.free_premium_trials TO authenticated;
GRANT ALL ON TABLE public.free_premium_trials TO service_role;

REVOKE ALL ON FUNCTION public.start_free_premium_trial() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_free_premium_trial() TO authenticated;