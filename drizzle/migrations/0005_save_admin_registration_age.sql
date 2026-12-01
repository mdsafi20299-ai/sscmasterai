CREATE OR REPLACE FUNCTION public.handle_new_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  registration_age smallint;
  age_text text := NEW.raw_user_meta_data ->> 'age';
BEGIN
  IF age_text ~ '^[0-9]{1,3}$' THEN
    registration_age := age_text::smallint;
    IF registration_age < 18 OR registration_age > 120 THEN
      registration_age := NULL;
    END IF;
  END IF;

  INSERT INTO public.profiles (user_id, full_name, ssc_batch, phone, avatar_url, age)
  VALUES (
    NEW.id,
    nullif(btrim(NEW.raw_user_meta_data ->> 'full_name'), ''),
    nullif(btrim(NEW.raw_user_meta_data ->> 'ssc_batch'), ''),
    nullif(btrim(NEW.raw_user_meta_data ->> 'phone'), ''),
    nullif(NEW.raw_user_meta_data ->> 'avatar_url', ''),
    registration_age
  )
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$function$;