CREATE UNIQUE INDEX subscriptions_unique_live_transaction_id_idx
ON public.subscriptions (lower(btrim(transaction_id)))
WHERE transaction_id IS NOT NULL AND status IN ('pending', 'active');