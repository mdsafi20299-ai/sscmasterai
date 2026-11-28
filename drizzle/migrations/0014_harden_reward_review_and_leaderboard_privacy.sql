ALTER TABLE public.profiles DROP CONSTRAINT profiles_district_allowed;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_district_allowed CHECK (
  district IS NULL OR
  (division='Barishal' AND district IN ('Barguna','Barishal','Bhola','Jhalokati','Patuakhali','Pirojpur')) OR
  (division='Chattogram' AND district IN ('Bandarban','Brahmanbaria','Chandpur','Chattogram','Cumilla','Cox’s Bazar','Feni','Khagrachhari','Lakshmipur','Noakhali','Rangamati')) OR
  (division='Dhaka' AND district IN ('Dhaka','Faridpur','Gazipur','Gopalganj','Kishoreganj','Madaripur','Manikganj','Munshiganj','Narayanganj','Narsingdi','Rajbari','Shariatpur','Tangail')) OR
  (division='Khulna' AND district IN ('Bagerhat','Chuadanga','Jashore','Jhenaidah','Khulna','Kushtia','Magura','Meherpur','Narail','Satkhira')) OR
  (division='Mymensingh' AND district IN ('Jamalpur','Mymensingh','Netrokona','Sherpur')) OR
  (division='Rajshahi' AND district IN ('Bogura','Joypurhat','Naogaon','Natore','Chapainawabganj','Pabna','Rajshahi','Sirajganj')) OR
  (division='Rangpur' AND district IN ('Dinajpur','Gaibandha','Kurigram','Lalmonirhat','Nilphamari','Panchagarh','Rangpur','Thakurgaon')) OR
  (division='Sylhet' AND district IN ('Habiganj','Moulvibazar','Sunamganj','Sylhet'))
);
CREATE POLICY "Super Admins inspect Skill practice submissions" ON public.skill_practice_attempts FOR SELECT TO authenticated USING (public.is_super_admin());
CREATE POLICY "Super Admins read practice evidence files" ON storage.objects FOR SELECT TO authenticated USING (bucket_id='skill-practice-files' AND public.is_super_admin());

CREATE OR REPLACE FUNCTION public.get_my_master_coin_summary()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_result jsonb;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'login_required'; END IF;
  SELECT jsonb_build_object(
    'balance',COALESCE((SELECT balance FROM public.coin_wallets WHERE user_id=v_user),0),
    'earned',COALESCE((SELECT sum(amount) FROM public.coin_transactions WHERE user_id=v_user AND transaction_type NOT IN ('premium_trial','master_coin_redemption','master_coin_refund')),0),
    'spent',COALESCE((SELECT sum(CASE WHEN transaction_type='master_coin_refund' THEN -amount ELSE amount END) FROM public.coin_transactions WHERE user_id=v_user AND transaction_type IN ('premium_trial','master_coin_redemption','master_coin_refund')),0),
    'pending_rewards',COALESCE((SELECT count(*) FROM public.master_coin_reward_claims WHERE user_id=v_user AND status='pending'),0),
    'recent_transactions',COALESCE((SELECT jsonb_agg(jsonb_build_object('id',t.id,'amount',t.amount,'reason',t.reason,'transaction_type',t.transaction_type,'created_at',t.created_at) ORDER BY t.created_at DESC) FROM (SELECT * FROM public.coin_transactions WHERE user_id=v_user ORDER BY created_at DESC LIMIT 25) t),'[]'::jsonb),
    'reward_claims',COALESCE((SELECT jsonb_agg(jsonb_build_object('id',c.id,'activity_key',c.activity_key,'reference_id',c.reference_id,'coin_amount',c.coin_amount_snapshot,'status',c.status,'reason',c.review_reason,'created_at',c.created_at) ORDER BY c.created_at DESC) FROM (SELECT * FROM public.master_coin_reward_claims WHERE user_id=v_user ORDER BY created_at DESC LIMIT 15) c),'[]'::jsonb),
    'redemptions',COALESCE((SELECT jsonb_agg(jsonb_build_object('id',r.id,'title',r.title_snapshot,'coin_cost',r.coin_cost,'status',r.status,'created_at',r.created_at) ORDER BY r.created_at DESC) FROM (SELECT * FROM public.master_coin_redemptions WHERE user_id=v_user ORDER BY created_at DESC LIMIT 15) r),'[]'::jsonb)
  ) INTO v_result;
  RETURN v_result;
END;
$function$;
REVOKE ALL ON FUNCTION public.get_my_master_coin_summary() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_master_coin_summary() TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_get_coin_reward_claim_evidence(_claim_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_claim public.master_coin_reward_claims%ROWTYPE;
  v_attempt record;
  v_project record;
  v_skill_id text;
  v_lesson_id text;
  v_completed text[];
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_super_admin() THEN RAISE EXCEPTION 'Super Admin access required'; END IF;
  SELECT * INTO v_claim FROM public.master_coin_reward_claims WHERE id=_claim_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'reward_claim_not_found'; END IF;
  IF v_claim.activity_key IN ('ai_practice','self_practice') AND v_claim.reference_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    SELECT id,skill_id,task_id,practice_mode,task_text,submission_text,ai_feedback,ai_score,attachments,status,created_at INTO v_attempt
      FROM public.skill_practice_attempts WHERE id=v_claim.reference_id::uuid AND user_id=v_claim.user_id;
    IF FOUND THEN RETURN jsonb_build_object('kind','practice','skill_id',v_attempt.skill_id,'task_id',v_attempt.task_id,'practice_mode',v_attempt.practice_mode,'task_text',v_attempt.task_text,'submission_text',v_attempt.submission_text,'ai_feedback',v_attempt.ai_feedback,'ai_score',v_attempt.ai_score,'attachments',v_attempt.attachments,'status',v_attempt.status,'created_at',v_attempt.created_at,'notice','Student-entered answers and AI feedback are evidence for review, not verified ranking scores.'); END IF;
  ELSIF v_claim.activity_key='lesson' AND position(':' in v_claim.reference_id)>0 THEN
    v_skill_id := split_part(v_claim.reference_id,':',1);
    v_lesson_id := split_part(v_claim.reference_id,':',2);
    SELECT completed_lesson_ids INTO v_completed FROM public.skill_progress WHERE user_id=v_claim.user_id AND skill_id=v_skill_id;
    RETURN jsonb_build_object('kind','lesson','skill_id',v_skill_id,'lesson_id',v_lesson_id,'completion_recorded',COALESCE(v_lesson_id=ANY(v_completed),false),'notice','Lesson completion is a student progress record and requires human review.');
  ELSIF v_claim.activity_key='project' AND v_claim.reference_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    SELECT id,skill_id,title,workspace_type,updated_at INTO v_project FROM public.skill_projects WHERE id=v_claim.reference_id::uuid AND user_id=v_claim.user_id;
    IF FOUND THEN RETURN jsonb_build_object('kind','project','skill_id',v_project.skill_id,'title',v_project.title,'workspace_type',v_project.workspace_type,'updated_at',v_project.updated_at,'notice','Project ownership is verified; project completion still requires human review.'); END IF;
  END IF;
  RETURN jsonb_build_object('kind','unlinked','activity_key',v_claim.activity_key,'reference_id',v_claim.reference_id,'notice','No linked evidence record was found.');
END;
$function$;
REVOKE ALL ON FUNCTION public.admin_get_coin_reward_claim_evidence(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_get_coin_reward_claim_evidence(uuid) TO authenticated;