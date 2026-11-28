ALTER TABLE public.profiles
  ADD COLUMN ranking_public boolean NOT NULL DEFAULT false,
  ADD COLUMN public_nickname text,
  ADD COLUMN division text,
  ADD COLUMN district text,
  ADD CONSTRAINT profiles_public_nickname_length CHECK (public_nickname IS NULL OR char_length(btrim(public_nickname)) BETWEEN 2 AND 40),
  ADD CONSTRAINT profiles_division_allowed CHECK (division IS NULL OR division IN ('Barishal','Chattogram','Dhaka','Khulna','Mymensingh','Rajshahi','Rangpur','Sylhet')),
  ADD CONSTRAINT profiles_district_allowed CHECK (district IS NULL OR district IN ('Bagerhat','Bandarban','Barguna','Barishal','Bhola','Bogura','Brahmanbaria','Chandpur','Chattogram','Chuadanga','Cox’s Bazar','Cumilla','Dhaka','Dinajpur','Faridpur','Feni','Gaibandha','Gazipur','Gopalganj','Habiganj','Jamalpur','Jashore','Jhalokati','Jhenaidah','Joypurhat','Khagrachhari','Khulna','Kishoreganj','Kurigram','Kushtia','Lakshmipur','Lalmonirhat','Madaripur','Magura','Manikganj','Meherpur','Moulvibazar','Munshiganj','Mymensingh','Naogaon','Narail','Narayanganj','Narsingdi','Natore','Netrokona','Nilphamari','Noakhali','Pabna','Panchagarh','Patuakhali','Pirojpur','Rajbari','Rajshahi','Rangamati','Rangpur','Satkhira','Shariatpur','Sherpur','Sirajganj','Sunamganj','Sylhet','Tangail','Thakurgaon'));

CREATE TABLE public.skill_practice_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  skill_id text NOT NULL,
  task_id text NOT NULL,
  practice_mode text NOT NULL CHECK (practice_mode IN ('ai','self')),
  task_text text NOT NULL DEFAULT '',
  submission_text text NOT NULL DEFAULT '',
  ai_feedback text,
  ai_score integer CHECK (ai_score IS NULL OR ai_score BETWEEN 0 AND 100),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT skill_practice_attempts_task_length CHECK (char_length(task_id) BETWEEN 1 AND 160),
  CONSTRAINT skill_practice_attempts_submission_length CHECK (char_length(submission_text) <= 20000),
  CONSTRAINT skill_practice_attempts_feedback_length CHECK (ai_feedback IS NULL OR char_length(ai_feedback) <= 12000)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.skill_practice_attempts TO authenticated;
GRANT ALL ON public.skill_practice_attempts TO service_role;
ALTER TABLE public.skill_practice_attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students manage own Skill practice history" ON public.skill_practice_attempts FOR ALL TO authenticated USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE INDEX skill_practice_attempts_user_recent_idx ON public.skill_practice_attempts (user_id, created_at DESC);

CREATE TABLE public.student_xp_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  source_type text NOT NULL CHECK (source_type IN ('lesson','ai_practice','self_practice','project','quiz','daily_challenge','streak','milestone','competition','admin_correction')),
  category text NOT NULL CHECK (category IN ('learning','practice','project','achievement')),
  source_id text NOT NULL,
  event_key text NOT NULL,
  points integer NOT NULL CHECK (points BETWEEN -10000 AND 100000),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT student_xp_events_user_event_unique UNIQUE (user_id, event_key)
);
GRANT SELECT ON public.student_xp_events TO authenticated;
GRANT ALL ON public.student_xp_events TO service_role;
ALTER TABLE public.student_xp_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students read own XP events" ON public.student_xp_events FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Super Admins read XP events" ON public.student_xp_events FOR SELECT TO authenticated USING (public.is_super_admin());
CREATE INDEX student_xp_events_category_recent_idx ON public.student_xp_events (category, created_at DESC, user_id);
CREATE INDEX student_xp_events_user_recent_idx ON public.student_xp_events (user_id, created_at DESC);

CREATE TABLE public.master_coin_reward_rules (
  activity_key text PRIMARY KEY CHECK (activity_key IN ('lesson','ai_practice','self_practice','project','quiz','daily_challenge','streak','milestone','competition')),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 2 AND 80),
  coin_amount integer CHECK (coin_amount IS NULL OR coin_amount BETWEEN 1 AND 1000000),
  xp_amount integer NOT NULL DEFAULT 0 CHECK (xp_amount BETWEEN 0 AND 10000),
  category text NOT NULL CHECK (category IN ('learning','practice','project','achievement')),
  enabled boolean NOT NULL DEFAULT false,
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT enabled_reward_must_be_configured CHECK (NOT enabled OR coin_amount IS NOT NULL)
);
GRANT SELECT ON public.master_coin_reward_rules TO authenticated;
GRANT ALL ON public.master_coin_reward_rules TO service_role;
ALTER TABLE public.master_coin_reward_rules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students read enabled configured reward rules" ON public.master_coin_reward_rules FOR SELECT TO authenticated USING (enabled AND coin_amount IS NOT NULL);
CREATE POLICY "Super Admins read all reward rules" ON public.master_coin_reward_rules FOR SELECT TO authenticated USING (public.is_super_admin());
INSERT INTO public.master_coin_reward_rules (activity_key, title, category) VALUES
  ('lesson','পাঠ সম্পন্ন','learning'),
  ('ai_practice','AI Practice সম্পন্ন','practice'),
  ('self_practice','নিজে Practice সম্পন্ন','practice'),
  ('project','প্রকল্প সম্পন্ন','project'),
  ('quiz','কুইজে উত্তীর্ণ','practice'),
  ('daily_challenge','দৈনিক চ্যালেঞ্জ','achievement'),
  ('streak','শেখার ধারাবাহিকতা','achievement'),
  ('milestone','শেখার মাইলফলক','achievement'),
  ('competition','অনুমোদিত প্রতিযোগিতা','achievement');

CREATE TABLE public.master_coin_reward_claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  activity_key text NOT NULL REFERENCES public.master_coin_reward_rules(activity_key),
  reference_id text NOT NULL,
  coin_amount_snapshot integer NOT NULL CHECK (coin_amount_snapshot BETWEEN 1 AND 1000000),
  xp_amount_snapshot integer NOT NULL DEFAULT 0 CHECK (xp_amount_snapshot BETWEEN 0 AND 10000),
  category_snapshot text NOT NULL CHECK (category_snapshot IN ('learning','practice','project','achievement')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  review_reason text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT master_coin_reward_claim_reference_unique UNIQUE (user_id, activity_key, reference_id),
  CONSTRAINT master_coin_reward_claim_reference_length CHECK (char_length(reference_id) BETWEEN 1 AND 200)
);
GRANT SELECT ON public.master_coin_reward_claims TO authenticated;
GRANT ALL ON public.master_coin_reward_claims TO service_role;
ALTER TABLE public.master_coin_reward_claims ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students read own reward claims" ON public.master_coin_reward_claims FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Super Admins read all reward claims" ON public.master_coin_reward_claims FOR SELECT TO authenticated USING (public.is_super_admin());
CREATE INDEX master_coin_reward_claims_pending_idx ON public.master_coin_reward_claims (created_at DESC) WHERE status = 'pending';

CREATE TABLE public.master_coin_reward_catalog (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 2 AND 100),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 1000),
  reward_type text NOT NULL CHECK (reward_type IN ('learning_resource','premium_content','template','badge','profile_decoration','platform_reward')),
  coin_cost integer CHECK (coin_cost IS NULL OR coin_cost BETWEEN 1 AND 1000000),
  enabled boolean NOT NULL DEFAULT false,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT enabled_catalog_item_must_be_configured CHECK (NOT enabled OR coin_cost IS NOT NULL)
);
GRANT SELECT ON public.master_coin_reward_catalog TO authenticated;
GRANT ALL ON public.master_coin_reward_catalog TO service_role;
ALTER TABLE public.master_coin_reward_catalog ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students read enabled configured reward catalog" ON public.master_coin_reward_catalog FOR SELECT TO authenticated USING (enabled AND coin_cost IS NOT NULL);
CREATE POLICY "Super Admins read all reward catalog items" ON public.master_coin_reward_catalog FOR SELECT TO authenticated USING (public.is_super_admin());

CREATE TABLE public.master_coin_redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  catalog_item_id uuid NOT NULL REFERENCES public.master_coin_reward_catalog(id),
  request_id uuid NOT NULL,
  title_snapshot text NOT NULL,
  coin_cost integer NOT NULL CHECK (coin_cost BETWEEN 1 AND 1000000),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','fulfilled','refunded')),
  review_reason text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT master_coin_redemptions_request_unique UNIQUE (user_id, request_id)
);
GRANT SELECT ON public.master_coin_redemptions TO authenticated;
GRANT ALL ON public.master_coin_redemptions TO service_role;
ALTER TABLE public.master_coin_redemptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students read own reward redemptions" ON public.master_coin_redemptions FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Super Admins read all reward redemptions" ON public.master_coin_redemptions FOR SELECT TO authenticated USING (public.is_super_admin());
CREATE INDEX master_coin_redemptions_pending_idx ON public.master_coin_redemptions (created_at DESC) WHERE status = 'pending';

CREATE OR REPLACE FUNCTION public.admin_upsert_master_coin_reward_rule(_activity_key text, _title text, _coin_amount integer, _xp_amount integer, _enabled boolean)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_admin uuid := auth.uid();
  v_category text;
BEGIN
  IF v_admin IS NULL OR NOT public.is_super_admin() THEN RAISE EXCEPTION 'Super Admin access required'; END IF;
  IF char_length(btrim(COALESCE(_title,''))) NOT BETWEEN 2 AND 80 OR _xp_amount IS NULL OR _xp_amount < 0 OR _xp_amount > 10000 THEN RAISE EXCEPTION 'invalid_reward_configuration'; END IF;
  IF _coin_amount IS NOT NULL AND (_coin_amount < 1 OR _coin_amount > 1000000) THEN RAISE EXCEPTION 'invalid_coin_amount'; END IF;
  IF COALESCE(_enabled,false) AND _coin_amount IS NULL THEN RAISE EXCEPTION 'coin_amount_required'; END IF;
  SELECT category INTO v_category FROM public.master_coin_reward_rules WHERE activity_key = _activity_key;
  IF v_category IS NULL THEN RAISE EXCEPTION 'unknown_activity'; END IF;
  UPDATE public.master_coin_reward_rules SET title = btrim(_title), coin_amount = _coin_amount, xp_amount = _xp_amount, enabled = COALESCE(_enabled,false), updated_by = v_admin, updated_at = now() WHERE activity_key = _activity_key;
  INSERT INTO public.admin_audit_logs(actor_user_id,action,resource_type,resource_id,reason,details)
    VALUES(v_admin,'coin.reward_rule.update','coin_reward_rule',_activity_key,'Updated reward configuration',jsonb_build_object('coin_amount',_coin_amount,'xp_amount',_xp_amount,'enabled',_enabled));
  RETURN true;
END;
$function$;
REVOKE ALL ON FUNCTION public.admin_upsert_master_coin_reward_rule(text,text,integer,integer,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_upsert_master_coin_reward_rule(text,text,integer,integer,boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.claim_master_coin_reward(_activity_key text, _reference_id text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_rule public.master_coin_reward_rules%ROWTYPE;
  v_claim_id uuid;
  v_status text;
  v_ref text := btrim(COALESCE(_reference_id,''));
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'login_required'; END IF;
  IF char_length(v_ref) NOT BETWEEN 1 AND 200 THEN RAISE EXCEPTION 'invalid_reference'; END IF;
  SELECT id,status INTO v_claim_id,v_status FROM public.master_coin_reward_claims WHERE user_id = v_user AND activity_key = _activity_key AND reference_id = v_ref;
  IF v_claim_id IS NOT NULL THEN RETURN jsonb_build_object('submitted',false,'duplicate',true,'claim_id',v_claim_id,'status',v_status); END IF;
  SELECT * INTO v_rule FROM public.master_coin_reward_rules WHERE activity_key = _activity_key AND enabled AND coin_amount IS NOT NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'reward_unavailable'; END IF;
  IF (SELECT count(*) FROM public.master_coin_reward_claims WHERE user_id = v_user AND status = 'pending') >= 20 THEN RAISE EXCEPTION 'too_many_pending_claims'; END IF;
  INSERT INTO public.master_coin_reward_claims(user_id,activity_key,reference_id,coin_amount_snapshot,xp_amount_snapshot,category_snapshot)
    VALUES(v_user,_activity_key,v_ref,v_rule.coin_amount,v_rule.xp_amount,v_rule.category)
    ON CONFLICT (user_id,activity_key,reference_id) DO NOTHING RETURNING id INTO v_claim_id;
  IF v_claim_id IS NULL THEN
    SELECT id,status INTO v_claim_id,v_status FROM public.master_coin_reward_claims WHERE user_id = v_user AND activity_key = _activity_key AND reference_id = v_ref;
    RETURN jsonb_build_object('submitted',false,'duplicate',true,'claim_id',v_claim_id,'status',v_status);
  END IF;
  RETURN jsonb_build_object('submitted',true,'duplicate',false,'claim_id',v_claim_id,'status','pending');
END;
$function$;
REVOKE ALL ON FUNCTION public.claim_master_coin_reward(text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_master_coin_reward(text,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_review_master_coin_reward_claim(_claim_id uuid, _decision text, _reason text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_admin uuid := auth.uid();
  v_claim public.master_coin_reward_claims%ROWTYPE;
  v_transaction uuid;
  v_balance integer;
  v_reason text := btrim(COALESCE(_reason,''));
BEGIN
  IF v_admin IS NULL OR NOT public.is_super_admin() THEN RAISE EXCEPTION 'Super Admin access required'; END IF;
  IF _decision NOT IN ('approve','reject') OR char_length(v_reason) NOT BETWEEN 1 AND 200 THEN RAISE EXCEPTION 'invalid_review'; END IF;
  SELECT * INTO v_claim FROM public.master_coin_reward_claims WHERE id = _claim_id AND status = 'pending' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'pending_claim_not_found'; END IF;
  IF _decision = 'approve' THEN
    INSERT INTO public.coin_wallets(user_id) VALUES(v_claim.user_id) ON CONFLICT(user_id) DO NOTHING;
    INSERT INTO public.coin_transactions(user_id,amount,reason,transaction_type,source_user_id,event_key)
      VALUES(v_claim.user_id,v_claim.coin_amount_snapshot,'Reward: ' || v_claim.activity_key,'master_coin_reward',v_admin,'master-reward:' || v_claim.id::text)
      ON CONFLICT(user_id,event_key) DO NOTHING RETURNING id INTO v_transaction;
    IF v_transaction IS NULL THEN RAISE EXCEPTION 'reward_already_applied'; END IF;
    UPDATE public.coin_wallets SET balance = balance + v_claim.coin_amount_snapshot, updated_at = now() WHERE user_id = v_claim.user_id RETURNING balance INTO v_balance;
    IF v_claim.xp_amount_snapshot > 0 THEN
      INSERT INTO public.student_xp_events(user_id,source_type,category,source_id,event_key,points)
        VALUES(v_claim.user_id,v_claim.activity_key,v_claim.category_snapshot,v_claim.id::text,'reward-claim:' || v_claim.id::text,v_claim.xp_amount_snapshot)
        ON CONFLICT(user_id,event_key) DO NOTHING;
    END IF;
    UPDATE public.master_coin_reward_claims SET status = 'approved', review_reason = v_reason, reviewed_by = v_admin, reviewed_at = now() WHERE id = v_claim.id;
    INSERT INTO public.notifications(user_id,title,body,created_by) VALUES(v_claim.user_id,'SSC Master Coin যোগ হয়েছে',v_claim.coin_amount_snapshot || ' Coins যোগ হয়েছে। কারণ: ' || v_reason,v_admin);
    INSERT INTO public.admin_audit_logs(actor_user_id,target_user_id,action,resource_type,resource_id,reason,details)
      VALUES(v_admin,v_claim.user_id,'coin.reward.approve','coin_reward_claim',v_claim.id::text,v_reason,jsonb_build_object('coins',v_claim.coin_amount_snapshot,'xp',v_claim.xp_amount_snapshot,'transaction_id',v_transaction));
    RETURN jsonb_build_object('status','approved','balance',v_balance,'coins',v_claim.coin_amount_snapshot,'xp',v_claim.xp_amount_snapshot);
  END IF;
  UPDATE public.master_coin_reward_claims SET status = 'rejected', review_reason = v_reason, reviewed_by = v_admin, reviewed_at = now() WHERE id = v_claim.id;
  INSERT INTO public.admin_audit_logs(actor_user_id,target_user_id,action,resource_type,resource_id,reason,details)
    VALUES(v_admin,v_claim.user_id,'coin.reward.reject','coin_reward_claim',v_claim.id::text,v_reason,jsonb_build_object('coins',v_claim.coin_amount_snapshot));
  INSERT INTO public.notifications(user_id,title,body,created_by) VALUES(v_claim.user_id,'Reward অনুরোধের ফল', 'Reward অনুরোধটি অনুমোদিত হয়নি। কারণ: ' || v_reason,v_admin);
  RETURN jsonb_build_object('status','rejected');
END;
$function$;
REVOKE ALL ON FUNCTION public.admin_review_master_coin_reward_claim(uuid,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_review_master_coin_reward_claim(uuid,text,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_upsert_master_coin_catalog(_id uuid, _title text, _description text, _reward_type text, _coin_cost integer, _enabled boolean)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_admin uuid := auth.uid();
  v_id uuid;
BEGIN
  IF v_admin IS NULL OR NOT public.is_super_admin() THEN RAISE EXCEPTION 'Super Admin access required'; END IF;
  IF char_length(btrim(COALESCE(_title,''))) NOT BETWEEN 2 AND 100 OR char_length(COALESCE(_description,'')) > 1000 THEN RAISE EXCEPTION 'invalid_catalog_item'; END IF;
  IF _reward_type NOT IN ('learning_resource','premium_content','template','badge','profile_decoration','platform_reward') THEN RAISE EXCEPTION 'invalid_reward_type'; END IF;
  IF _coin_cost IS NOT NULL AND (_coin_cost < 1 OR _coin_cost > 1000000) THEN RAISE EXCEPTION 'invalid_coin_cost'; END IF;
  IF COALESCE(_enabled,false) AND _coin_cost IS NULL THEN RAISE EXCEPTION 'coin_cost_required'; END IF;
  IF _id IS NULL THEN
    INSERT INTO public.master_coin_reward_catalog(title,description,reward_type,coin_cost,enabled,created_by)
      VALUES(btrim(_title),COALESCE(_description,''),_reward_type,_coin_cost,COALESCE(_enabled,false),v_admin) RETURNING id INTO v_id;
  ELSE
    UPDATE public.master_coin_reward_catalog SET title=btrim(_title),description=COALESCE(_description,''),reward_type=_reward_type,coin_cost=_coin_cost,enabled=COALESCE(_enabled,false),updated_at=now() WHERE id=_id RETURNING id INTO v_id;
    IF v_id IS NULL THEN RAISE EXCEPTION 'catalog_item_not_found'; END IF;
  END IF;
  INSERT INTO public.admin_audit_logs(actor_user_id,action,resource_type,resource_id,reason,details)
    VALUES(v_admin,'coin.catalog.upsert','coin_reward_catalog',v_id::text,'Updated reward catalog item',jsonb_build_object('title',btrim(_title),'coin_cost',_coin_cost,'enabled',_enabled));
  RETURN v_id;
END;
$function$;
REVOKE ALL ON FUNCTION public.admin_upsert_master_coin_catalog(uuid,text,text,text,integer,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_upsert_master_coin_catalog(uuid,text,text,text,integer,boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.redeem_master_coin_reward(_item_id uuid, _request_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_item public.master_coin_reward_catalog%ROWTYPE;
  v_redemption_id uuid;
  v_balance integer;
  v_event_key text := 'master-redeem:' || _request_id::text;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'login_required'; END IF;
  IF _item_id IS NULL OR _request_id IS NULL THEN RAISE EXCEPTION 'invalid_redemption'; END IF;
  SELECT id,status,coin_cost INTO v_redemption_id, v_balance, v_balance FROM public.master_coin_redemptions WHERE user_id=v_user AND request_id=_request_id;
  IF v_redemption_id IS NOT NULL THEN RETURN jsonb_build_object('redeemed',false,'duplicate',true,'redemption_id',v_redemption_id,'status',v_balance); END IF;
  SELECT * INTO v_item FROM public.master_coin_reward_catalog WHERE id=_item_id AND enabled AND coin_cost IS NOT NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'reward_unavailable'; END IF;
  INSERT INTO public.coin_wallets(user_id) VALUES(v_user) ON CONFLICT(user_id) DO NOTHING;
  SELECT balance INTO v_balance FROM public.coin_wallets WHERE user_id=v_user FOR UPDATE;
  IF v_balance < v_item.coin_cost THEN RAISE EXCEPTION 'insufficient_coin_balance'; END IF;
  INSERT INTO public.master_coin_redemptions(user_id,catalog_item_id,request_id,title_snapshot,coin_cost)
    VALUES(v_user,_item_id,_request_id,v_item.title,v_item.coin_cost) ON CONFLICT(user_id,request_id) DO NOTHING RETURNING id INTO v_redemption_id;
  IF v_redemption_id IS NULL THEN
    SELECT id INTO v_redemption_id FROM public.master_coin_redemptions WHERE user_id=v_user AND request_id=_request_id;
    RETURN jsonb_build_object('redeemed',false,'duplicate',true,'redemption_id',v_redemption_id);
  END IF;
  UPDATE public.coin_wallets SET balance=balance-v_item.coin_cost,updated_at=now() WHERE user_id=v_user RETURNING balance INTO v_balance;
  INSERT INTO public.coin_transactions(user_id,amount,reason,transaction_type,event_key)
    VALUES(v_user,v_item.coin_cost,'Reward redemption: ' || v_item.title,'master_coin_redemption',v_event_key);
  RETURN jsonb_build_object('redeemed',true,'duplicate',false,'redemption_id',v_redemption_id,'balance',v_balance,'status','pending');
END;
$function$;
REVOKE ALL ON FUNCTION public.redeem_master_coin_reward(uuid,uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.redeem_master_coin_reward(uuid,uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_review_master_coin_redemption(_redemption_id uuid, _decision text, _reason text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_admin uuid := auth.uid();
  v_redemption public.master_coin_redemptions%ROWTYPE;
  v_balance integer;
  v_reason text := btrim(COALESCE(_reason,''));
BEGIN
  IF v_admin IS NULL OR NOT public.is_super_admin() THEN RAISE EXCEPTION 'Super Admin access required'; END IF;
  IF _decision NOT IN ('fulfill','refund') OR char_length(v_reason) NOT BETWEEN 1 AND 200 THEN RAISE EXCEPTION 'invalid_review'; END IF;
  SELECT * INTO v_redemption FROM public.master_coin_redemptions WHERE id=_redemption_id AND status='pending' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'pending_redemption_not_found'; END IF;
  IF _decision='refund' THEN
    UPDATE public.coin_wallets SET balance=balance+v_redemption.coin_cost,updated_at=now() WHERE user_id=v_redemption.user_id RETURNING balance INTO v_balance;
    INSERT INTO public.coin_transactions(user_id,amount,reason,transaction_type,source_user_id,event_key)
      VALUES(v_redemption.user_id,v_redemption.coin_cost,'Refund: ' || v_reason,'master_coin_refund',v_admin,'master-refund:' || v_redemption.id::text);
    UPDATE public.master_coin_redemptions SET status='refunded',review_reason=v_reason,reviewed_by=v_admin,reviewed_at=now() WHERE id=v_redemption.id;
    INSERT INTO public.notifications(user_id,title,body,created_by) VALUES(v_redemption.user_id,'Coin Reward ফেরত হয়েছে',v_redemption.coin_cost || ' Coins ফেরত হয়েছে। কারণ: ' || v_reason,v_admin);
  ELSE
    UPDATE public.master_coin_redemptions SET status='fulfilled',review_reason=v_reason,reviewed_by=v_admin,reviewed_at=now() WHERE id=v_redemption.id;
  END IF;
  INSERT INTO public.admin_audit_logs(actor_user_id,target_user_id,action,resource_type,resource_id,reason,details)
    VALUES(v_admin,v_redemption.user_id,'coin.redemption.' || _decision,'coin_redemption',v_redemption.id::text,v_reason,jsonb_build_object('coins',v_redemption.coin_cost,'balance',v_balance));
  RETURN jsonb_build_object('status',CASE WHEN _decision='refund' THEN 'refunded' ELSE 'fulfilled' END,'balance',v_balance);
END;
$function$;
REVOKE ALL ON FUNCTION public.admin_review_master_coin_redemption(uuid,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_review_master_coin_redemption(uuid,text,text) TO authenticated;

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
    'earned',COALESCE((SELECT sum(amount) FROM public.coin_transactions WHERE user_id=v_user AND transaction_type NOT IN ('premium_trial','master_coin_redemption')),0),
    'spent',COALESCE((SELECT sum(amount) FROM public.coin_transactions WHERE user_id=v_user AND transaction_type IN ('premium_trial','master_coin_redemption')),0),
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

CREATE OR REPLACE FUNCTION public.get_student_ranking(_period text DEFAULT 'all', _category text DEFAULT 'overall', _scope text DEFAULT 'national', _division text DEFAULT NULL, _district text DEFAULT NULL, _limit integer DEFAULT 25, _offset integer DEFAULT 0)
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
  IF _period NOT IN ('week','month','all') OR _category NOT IN ('overall','learning','practice','project','achievement') OR _scope NOT IN ('national','division','district') THEN RAISE EXCEPTION 'invalid_ranking_filter'; END IF;
  IF _limit IS NULL OR _limit < 1 OR _limit > 100 OR _offset IS NULL OR _offset < 0 OR _offset > 100000 THEN RAISE EXCEPTION 'invalid_pagination'; END IF;
  IF _scope IN ('division','district') AND _division IS NULL THEN RAISE EXCEPTION 'division_required'; END IF;
  IF _scope='district' AND _district IS NULL THEN RAISE EXCEPTION 'district_required'; END IF;
  WITH totals AS (
    SELECT e.user_id,
      GREATEST(0,SUM(e.points))::integer AS xp,
      COUNT(*) FILTER (WHERE e.points > 0)::integer AS activity_count,
      MIN(e.created_at) FILTER (WHERE e.points > 0) AS first_activity
    FROM public.student_xp_events e
    WHERE (_period='all' OR (_period='week' AND e.created_at >= now()-interval '7 days') OR (_period='month' AND e.created_at >= now()-interval '30 days'))
      AND (_category='overall' OR e.category=_category)
    GROUP BY e.user_id
  ), ranked AS (
    SELECT ROW_NUMBER() OVER (ORDER BY COALESCE(t.xp,0) DESC,COALESCE(t.activity_count,0) DESC,t.first_activity ASC NULLS LAST,lower(p.public_nickname) ASC) AS rank,
      p.user_id,p.public_nickname,p.division,p.district,COALESCE(t.xp,0)::integer AS xp,COALESCE(t.activity_count,0)::integer AS activity_count,COALESCE(w.balance,0)::integer AS coin_balance
    FROM public.profiles p
    LEFT JOIN totals t ON t.user_id=p.user_id
    LEFT JOIN public.coin_wallets w ON w.user_id=p.user_id
    WHERE p.ranking_public AND char_length(btrim(COALESCE(p.public_nickname,''))) BETWEEN 2 AND 40 AND COALESCE(t.xp,0)>0
      AND (_scope='national' OR p.division=_division)
      AND (_scope<>'district' OR p.district=_district)
  )
  SELECT jsonb_build_object(
    'entries',COALESCE((SELECT jsonb_agg(jsonb_build_object('rank',r.rank,'name',r.public_nickname,'division',r.division,'district',r.district,'xp',r.xp,'verified_activities',r.activity_count,'coin_balance',r.coin_balance,'is_me',r.user_id=v_user) ORDER BY r.rank) FROM ranked r WHERE r.rank>_offset AND r.rank<=_offset+_limit),'[]'::jsonb),
    'my_rank',(SELECT r.rank FROM ranked r WHERE r.user_id=v_user),
    'my_xp',(SELECT r.xp FROM ranked r WHERE r.user_id=v_user),
    'total_count',(SELECT count(*) FROM ranked)
  ) INTO v_result;
  RETURN v_result;
END;
$function$;
REVOKE ALL ON FUNCTION public.get_student_ranking(text,text,text,text,text,integer,integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_student_ranking(text,text,text,text,text,integer,integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_adjust_student_xp(_target_user_id uuid, _points integer, _category text, _reason text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_admin uuid := auth.uid();
  v_event_id uuid;
  v_reason text := btrim(COALESCE(_reason,''));
BEGIN
  IF v_admin IS NULL OR NOT public.is_super_admin() THEN RAISE EXCEPTION 'Super Admin access required'; END IF;
  IF _target_user_id IS NULL OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE user_id=_target_user_id) THEN RAISE EXCEPTION 'student_not_found'; END IF;
  IF _points IS NULL OR _points=0 OR _points < -5000 OR _points > 5000 OR _category NOT IN ('learning','practice','project','achievement') OR char_length(v_reason) NOT BETWEEN 1 AND 200 THEN RAISE EXCEPTION 'invalid_xp_adjustment'; END IF;
  INSERT INTO public.student_xp_events(user_id,source_type,category,source_id,event_key,points)
    VALUES(_target_user_id,'admin_correction',_category,gen_random_uuid()::text,'admin-correction:' || gen_random_uuid()::text,_points) RETURNING id INTO v_event_id;
  INSERT INTO public.admin_audit_logs(actor_user_id,target_user_id,action,resource_type,resource_id,reason,details)
    VALUES(v_admin,_target_user_id,'ranking.xp.adjust','student_xp_event',v_event_id::text,v_reason,jsonb_build_object('points',_points,'category',_category));
  RETURN jsonb_build_object('event_id',v_event_id,'points',_points);
END;
$function$;
REVOKE ALL ON FUNCTION public.admin_adjust_student_xp(uuid,integer,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_adjust_student_xp(uuid,integer,text,text) TO authenticated;