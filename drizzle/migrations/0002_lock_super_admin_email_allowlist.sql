REVOKE ALL ON TABLE public.super_admin_email_allowlist FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.super_admin_email_allowlist TO service_role;