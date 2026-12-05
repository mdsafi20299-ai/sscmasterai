CREATE OR REPLACE FUNCTION public.admin_list_credit_payments() RETURNS TABLE(id uuid,email text,full_name text,plan_type text,amount integer,payment_method text,transaction_id text,screenshot_url text,created_at timestamptz) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_super_admin() THEN RAISE EXCEPTION 'not_authorized'; END IF;
 RETURN QUERY SELECT r.id,u.email::text,p.full_name,r.credits::text||' Credits',r.amount,r.payment_method,r.transaction_id,NULL::text,r.created_at FROM public.credit_payment_requests r JOIN auth.users u ON u.id=r.user_id LEFT JOIN public.profiles p ON p.user_id=r.user_id WHERE r.status='pending' ORDER BY r.created_at LIMIT 100;
END; $$;
CREATE FUNCTION public.prevent_credit_receipt_reuse() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE t text:=upper(trim(NEW.transaction_id));
BEGIN
 IF t IS NULL OR t='' THEN RETURN NEW; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(t,0));
 IF EXISTS(SELECT 1 FROM public.credit_payment_requests WHERE transaction_id=t) THEN RAISE EXCEPTION 'transaction_already_used'; END IF;
 RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.prevent_credit_receipt_reuse() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER prevent_credit_receipt_reuse BEFORE INSERT OR UPDATE OF transaction_id ON public.subscriptions FOR EACH ROW EXECUTE FUNCTION public.prevent_credit_receipt_reuse();