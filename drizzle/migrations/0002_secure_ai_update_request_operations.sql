CREATE OR REPLACE FUNCTION public.submit_ai_update_request(
  _user_id uuid,
  _scope text,
  _update_name text,
  _target_feature text,
  _current_configuration text,
  _requested_changes text,
  _description text,
  _expected_result text,
  _additional_instructions text,
  _personal_setting_key text,
  _personal_setting_value text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_request_id uuid;
BEGIN
  IF COALESCE(auth.role(), '') <> 'service_role' THEN RAISE EXCEPTION 'service_role_required'; END IF;
  IF _user_id IS NULL OR _scope NOT IN ('personal', 'application') THEN RAISE EXCEPTION 'invalid_update_request'; END IF;
  IF _scope = 'personal' THEN
    IF _personal_setting_key NOT IN ('profile_name', 'language', 'chat_history_enabled', 'ai_memory_enabled') THEN
      RAISE EXCEPTION 'personal_setting_not_supported';
    END IF;
    IF _personal_setting_key = 'profile_name' AND char_length(btrim(COALESCE(_personal_setting_value, ''))) NOT BETWEEN 1 AND 80 THEN
      RAISE EXCEPTION 'invalid_profile_name';
    END IF;
    IF _personal_setting_key = 'language' AND _personal_setting_value NOT IN ('bn', 'en') THEN
      RAISE EXCEPTION 'invalid_language';
    END IF;
    IF _personal_setting_key IN ('chat_history_enabled', 'ai_memory_enabled') AND _personal_setting_value NOT IN ('true', 'false') THEN
      RAISE EXCEPTION 'invalid_boolean_setting';
    END IF;
  ELSIF _personal_setting_key IS NOT NULL OR _personal_setting_value IS NOT NULL THEN
    RAISE EXCEPTION 'application_request_cannot_set_personal_preferences';
  END IF;

  INSERT INTO public.ai_update_requests (
    user_id, scope, update_name, target_feature, current_configuration, requested_changes,
    description, expected_result, additional_instructions, personal_setting_key, personal_setting_value
  ) VALUES (
    _user_id, _scope, btrim(_update_name), btrim(_target_feature), COALESCE(_current_configuration, ''),
    btrim(_requested_changes), btrim(_description), btrim(_expected_result),
    COALESCE(_additional_instructions, ''), _personal_setting_key, _personal_setting_value
  ) RETURNING id INTO v_request_id;

  INSERT INTO public.admin_audit_logs (actor_user_id, target_user_id, action, resource_type, resource_id, reason, details)
    VALUES (_user_id, _user_id, 'ai_update.submit', 'ai_update_request', v_request_id::text,
      'User submitted an AI update request',
      jsonb_build_object('scope', _scope, 'title', btrim(_update_name), 'target_feature', btrim(_target_feature)));
  RETURN v_request_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.apply_personal_ai_update(_user_id uuid, _request_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_request public.ai_update_requests%ROWTYPE;
  v_setting_key text;
  v_setting_value text;
  v_preferences jsonb;
BEGIN
  IF COALESCE(auth.role(), '') <> 'service_role' THEN RAISE EXCEPTION 'service_role_required'; END IF;
  IF _user_id IS NULL OR _request_id IS NULL THEN RAISE EXCEPTION 'user_and_request_required'; END IF;
  SELECT * INTO v_request FROM public.ai_update_requests
    WHERE id = _request_id AND user_id = _user_id FOR UPDATE;
  IF NOT FOUND OR v_request.scope <> 'personal' OR v_request.status <> 'submitted' THEN
    RAISE EXCEPTION 'personal_update_not_available';
  END IF;
  v_setting_key := v_request.personal_setting_key;
  v_setting_value := v_request.personal_setting_value;
  IF v_setting_key NOT IN ('profile_name', 'language', 'chat_history_enabled', 'ai_memory_enabled') THEN
    RAISE EXCEPTION 'personal_setting_not_supported';
  END IF;

  IF v_setting_key = 'profile_name' THEN
    IF char_length(btrim(COALESCE(v_setting_value, ''))) NOT BETWEEN 1 AND 80 THEN RAISE EXCEPTION 'invalid_profile_name'; END IF;
    UPDATE public.profiles SET full_name = btrim(v_setting_value), updated_at = now() WHERE user_id = _user_id;
  ELSE
    IF v_setting_key = 'language' AND v_setting_value NOT IN ('bn', 'en') THEN RAISE EXCEPTION 'invalid_language'; END IF;
    IF v_setting_key IN ('chat_history_enabled', 'ai_memory_enabled') AND v_setting_value NOT IN ('true', 'false') THEN RAISE EXCEPTION 'invalid_boolean_setting'; END IF;
    SELECT preferences INTO v_preferences FROM public.profiles WHERE user_id = _user_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'profile_missing'; END IF;
    v_preferences := COALESCE(v_preferences, '{}'::jsonb) || CASE v_setting_key
      WHEN 'language' THEN jsonb_build_object('language', v_setting_value)
      WHEN 'chat_history_enabled' THEN jsonb_build_object('chatHistoryEnabled', v_setting_value::boolean)
      WHEN 'ai_memory_enabled' THEN jsonb_build_object('aiMemoryEnabled', v_setting_value::boolean)
      ELSE '{}'::jsonb
    END;
    UPDATE public.profiles SET preferences = v_preferences, updated_at = now() WHERE user_id = _user_id;
  END IF;

  UPDATE public.ai_update_requests SET status = 'applied', applied_at = now(), updated_at = now()
    WHERE id = _request_id AND user_id = _user_id;
  INSERT INTO public.admin_audit_logs (actor_user_id, target_user_id, action, resource_type, resource_id, reason, details)
    VALUES (_user_id, _user_id, 'ai_update.apply_personal', 'ai_update_request', _request_id::text,
      'User approved a supported personal setting change',
      jsonb_build_object('setting_key', v_setting_key, 'status', 'applied'));
  RETURN jsonb_build_object('id', _request_id, 'status', 'applied', 'setting_key', v_setting_key, 'value', v_setting_value);
END;
$function$;

REVOKE ALL ON FUNCTION public.submit_ai_update_request(uuid, text, text, text, text, text, text, text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_ai_update_request(uuid, text, text, text, text, text, text, text, text, text, text) TO service_role;
REVOKE ALL ON FUNCTION public.apply_personal_ai_update(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_personal_ai_update(uuid, uuid) TO service_role;