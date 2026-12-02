CREATE OR REPLACE FUNCTION public.sync_master_profile_to_reels_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.reels_profiles
  SET full_name = CASE WHEN NEW.full_name IS NOT NULL AND btrim(NEW.full_name) <> '' THEN NEW.full_name ELSE full_name END,
      ssc_batch = COALESCE(NEW.ssc_batch, '')
  WHERE user_id = NEW.user_id;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.sync_master_profile_to_reels_profile() FROM PUBLIC;
CREATE TRIGGER sync_master_profile_to_reels_profile_trigger
AFTER UPDATE OF full_name, ssc_batch ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.sync_master_profile_to_reels_profile();