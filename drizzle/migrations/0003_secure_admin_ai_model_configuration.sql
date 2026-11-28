ALTER TABLE public.ai_model_slots DROP CONSTRAINT ai_model_slots_model_check;
UPDATE public.ai_model_slots SET display_name = 'Gemini 3.6 Flash', model_id = 'google/gemini-3.6-flash', provider = 'google', updated_at = now() WHERE id = 'model-06';
ALTER TABLE public.ai_model_slots ADD CONSTRAINT ai_model_slots_model_check CHECK (model_id IN (
  'openai/gpt-6-astra', 'openai/gpt-6-sol', 'openai/gpt-6.2-astra', 'openai/gpt-5.5',
  'google/gemini-3.1-pro-preview', 'google/gemini-3.6-flash', 'google/gemini-4-neon'
));
REVOKE INSERT, UPDATE ON public.ai_model_slots FROM authenticated;
GRANT SELECT ON public.ai_model_slots TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_set_ai_model_slot(_id text, _display_name text, _is_enabled boolean)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_admin_id uuid := auth.uid();
  v_model_id text;
  v_name text := btrim(COALESCE(_display_name, ''));
BEGIN
  IF v_admin_id IS NULL OR NOT public.is_super_admin() THEN RAISE EXCEPTION 'Super Admin access required'; END IF;
  IF _id IS NULL OR _is_enabled IS NULL OR char_length(v_name) < 1 OR char_length(v_name) > 60 THEN RAISE EXCEPTION 'invalid_model_configuration'; END IF;
  UPDATE public.ai_model_slots SET display_name = v_name, is_enabled = _is_enabled, updated_at = now()
    WHERE id = _id RETURNING model_id INTO v_model_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'model_slot_not_found'; END IF;
  INSERT INTO public.admin_audit_logs (actor_user_id, action, resource_type, resource_id, reason, details)
    VALUES (v_admin_id, 'ai_model.configure', 'ai_model_slot', _id, 'Admin changed AI model settings',
      jsonb_build_object('model_id', v_model_id, 'display_name', v_name, 'is_enabled', _is_enabled));
  RETURN true;
END;
$function$;
REVOKE ALL ON FUNCTION public.admin_set_ai_model_slot(text, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_ai_model_slot(text, text, boolean) TO authenticated;