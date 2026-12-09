ALTER TABLE public.chat_messages
  ADD COLUMN outcome_status text NOT NULL DEFAULT 'complete'
  CHECK (outcome_status IN ('complete', 'partial', 'failed'));
COMMENT ON COLUMN public.chat_messages.outcome_status IS 'Assistant delivery result used to keep failed or partial replies out of successful answer actions.';