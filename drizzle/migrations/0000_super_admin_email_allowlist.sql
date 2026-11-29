CREATE TABLE public.super_admin_email_allowlist (
  email text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT super_admin_email_allowlist_email_normalized CHECK (email = lower(btrim(email)) AND position('@' in email) > 1)
);
GRANT ALL ON public.super_admin_email_allowlist TO service_role;
ALTER TABLE public.super_admin_email_allowlist ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Service role manages Super Admin allowlist"
  ON public.super_admin_email_allowlist
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
INSERT INTO public.super_admin_email_allowlist (email)
VALUES ('mdsafi20277@gmail.com'), ('mdsafi20299@gmail.com')
ON CONFLICT (email) DO NOTHING;