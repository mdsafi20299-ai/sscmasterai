CREATE TABLE public.credit_payment_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, request_id uuid NOT NULL, credits integer NOT NULL CHECK (credits IN (100,120,150,200)), amount integer NOT NULL, payment_method text NOT NULL CHECK (payment_method IN ('bkash','nagad')), transaction_id text NOT NULL CHECK (length(transaction_id) BETWEEN 6 AND 100), status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')), created_at timestamptz NOT NULL DEFAULT now(), reviewed_at timestamptz,
 UNIQUE(user_id,request_id), UNIQUE(transaction_id), CHECK (amount = CASE credits WHEN 100 THEN 20 WHEN 120 THEN 25 WHEN 150 THEN 30 WHEN 200 THEN 35 END)
);
GRANT SELECT ON public.credit_payment_requests TO authenticated;
GRANT ALL ON public.credit_payment_requests TO service_role;
ALTER TABLE public.credit_payment_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read credit payments" ON public.credit_payment_requests FOR SELECT TO authenticated USING (user_id=(select auth.uid()));
CREATE FUNCTION public.request_credit_payment(_request_id uuid, _credits integer, _payment_method text, _transaction_id text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE u uuid:=auth.uid(); a integer; t text:=upper(trim(_transaction_id)); r public.credit_payment_requests%ROWTYPE;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'login_required'; END IF;
 a:=CASE _credits WHEN 100 THEN 20 WHEN 120 THEN 25 WHEN 150 THEN 30 WHEN 200 THEN 35 END;
 IF a IS NULL OR _request_id IS NULL OR _payment_method IS NULL OR _payment_method NOT IN ('bkash','nagad') OR t IS NULL OR t !~ '^[A-Z0-9-]{6,100}$' THEN RAISE EXCEPTION 'invalid_payment'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(t,0));
 SELECT * INTO r FROM public.credit_payment_requests WHERE user_id=u AND request_id=_request_id;
 IF FOUND THEN
  IF r.credits<>_credits OR r.payment_method<>_payment_method OR r.transaction_id<>t THEN RAISE EXCEPTION 'request_mismatch'; END IF;
  RETURN jsonb_build_object('id',r.id,'status',r.status,'credits',r.credits,'amount',r.amount,'duplicate',true);
 END IF;
 IF EXISTS(SELECT 1 FROM public.subscriptions WHERE upper(trim(transaction_id))=t) THEN RAISE EXCEPTION 'transaction_already_used'; END IF;
 INSERT INTO public.credit_payment_requests(user_id,request_id,credits,amount,payment_method,transaction_id) VALUES(u,_request_id,_credits,a,_payment_method,t) RETURNING * INTO r;
 RETURN jsonb_build_object('id',r.id,'status',r.status,'credits',r.credits,'amount',r.amount,'duplicate',false);
END; $$;
REVOKE ALL ON FUNCTION public.request_credit_payment(uuid,integer,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.request_credit_payment(uuid,integer,text,text) TO authenticated,service_role;
CREATE FUNCTION public.admin_list_credit_payments() RETURNS TABLE(id uuid,email text,full_name text,plan_type text,amount integer,payment_method text,transaction_id text,screenshot_url text,created_at timestamptz) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_super_admin() THEN RAISE EXCEPTION 'not_authorized'; END IF;
 RETURN QUERY SELECT r.id,p.email::text,p.full_name,r.credits::text||' Credits',r.amount,r.payment_method,r.transaction_id,NULL::text,r.created_at FROM public.credit_payment_requests r LEFT JOIN public.profiles p ON p.user_id=r.user_id WHERE r.status='pending' ORDER BY r.created_at LIMIT 100;
END; $$;
REVOKE ALL ON FUNCTION public.admin_list_credit_payments() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_list_credit_payments() TO authenticated,service_role;
CREATE FUNCTION public.admin_review_credit_payment(_payment_id uuid,_decision text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.credit_payment_requests%ROWTYPE; a uuid:=auth.uid();
BEGIN
 IF a IS NULL OR NOT public.is_super_admin() THEN RAISE EXCEPTION 'not_authorized'; END IF;
 IF _decision IS NULL OR _decision NOT IN ('approve','reject') THEN RAISE EXCEPTION 'invalid_decision'; END IF;
 SELECT * INTO r FROM public.credit_payment_requests WHERE id=_payment_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'payment_not_found'; END IF;
 IF r.status<>'pending' THEN RETURN false; END IF;
 IF _decision='approve' THEN
  INSERT INTO public.purchased_credit_wallets(user_id,balance) VALUES(r.user_id,r.credits) ON CONFLICT(user_id) DO UPDATE SET balance=purchased_credit_wallets.balance+EXCLUDED.balance,updated_at=now();
 END IF;
 UPDATE public.credit_payment_requests SET status=CASE _decision WHEN 'approve' THEN 'approved' ELSE 'rejected' END,reviewed_at=now() WHERE id=r.id;
 INSERT INTO public.admin_audit_logs(actor_user_id,target_user_id,action,resource_type,resource_id,reason,details) VALUES(a,r.user_id,'credit_payment.'||_decision,'credit_payment',r.id::text,'Admin reviewed external payment',jsonb_build_object('credits',r.credits,'amount',r.amount));
 INSERT INTO public.notifications(user_id,title,body,created_by) VALUES(r.user_id,CASE _decision WHEN 'approve' THEN 'ক্রেডিট যোগ হয়েছে' ELSE 'ক্রেডিট পেমেন্ট প্রত্যাখ্যাত' END,CASE _decision WHEN 'approve' THEN r.credits::text||' ক্রেডিট তোমার ব্যালেন্সে যোগ হয়েছে।' ELSE 'তোমার পেমেন্ট অনুরোধ অনুমোদিত হয়নি।' END,a);
 RETURN true;
END; $$;
REVOKE ALL ON FUNCTION public.admin_review_credit_payment(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_review_credit_payment(uuid,text) TO authenticated,service_role;