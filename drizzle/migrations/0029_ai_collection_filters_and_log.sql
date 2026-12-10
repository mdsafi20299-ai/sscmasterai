ALTER TABLE public.ai_answer_collection_items
  ADD COLUMN question text CHECK (question IS NULL OR char_length(question) <= 4000),
  ADD COLUMN question_type text CHECK (question_type IS NULL OR char_length(question_type) <= 40),
  ADD COLUMN subject text CHECK (subject IS NULL OR char_length(subject) <= 120);

CREATE TABLE public.ai_answer_collection_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  actor_user_id uuid,
  item_id uuid,
  action text NOT NULL CHECK (action IN ('added','removed')),
  kind text NOT NULL,
  title text NOT NULL,
  subject text,
  question_type text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ai_answer_collection_events_user_created_idx ON public.ai_answer_collection_events (user_id, created_at DESC);
ALTER TABLE public.ai_answer_collection_events ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.ai_answer_collection_events TO authenticated;
CREATE POLICY "Owners read their collection log" ON public.ai_answer_collection_events FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.log_ai_answer_collection_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.ai_answer_collection_events (user_id, actor_user_id, item_id, action, kind, title, subject, question_type)
    VALUES (NEW.user_id, auth.uid(), NEW.id, 'added', NEW.kind, NEW.title, NEW.subject, NEW.question_type);
    RETURN NEW;
  END IF;
  INSERT INTO public.ai_answer_collection_events (user_id, actor_user_id, item_id, action, kind, title, subject, question_type)
  VALUES (OLD.user_id, auth.uid(), OLD.id, 'removed', OLD.kind, OLD.title, OLD.subject, OLD.question_type);
  RETURN OLD;
END $$;
REVOKE EXECUTE ON FUNCTION public.log_ai_answer_collection_change() FROM public, anon, authenticated;

CREATE TRIGGER ai_answer_collection_items_log
AFTER INSERT OR DELETE ON public.ai_answer_collection_items
FOR EACH ROW EXECUTE FUNCTION public.log_ai_answer_collection_change();