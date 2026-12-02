CREATE TABLE public.reels_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_a uuid NOT NULL,
  participant_b uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT reels_conversations_distinct CHECK (participant_a <> participant_b),
  CONSTRAINT reels_conversations_ordered CHECK (participant_a < participant_b),
  CONSTRAINT reels_conversations_pair_unique UNIQUE (participant_a, participant_b)
);
GRANT SELECT, INSERT ON public.reels_conversations TO authenticated;
GRANT ALL ON public.reels_conversations TO service_role;
ALTER TABLE public.reels_conversations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Only participants view conversations" ON public.reels_conversations FOR SELECT TO authenticated USING (auth.uid() IN (participant_a, participant_b));
CREATE POLICY "Users start conversations as a participant" ON public.reels_conversations FOR INSERT TO authenticated WITH CHECK (auth.uid() IN (participant_a, participant_b));

CREATE TABLE public.reels_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.reels_conversations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL,
  body text NOT NULL DEFAULT '' CHECK (char_length(body) <= 2000),
  attachment_path text,
  attachment_type text CHECK (attachment_type IS NULL OR attachment_type IN ('image', 'video')),
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz,
  CONSTRAINT reels_messages_content CHECK (char_length(body) > 0 OR attachment_path IS NOT NULL)
);
GRANT SELECT, INSERT ON public.reels_messages TO authenticated;
GRANT UPDATE (read_at) ON public.reels_messages TO authenticated;
GRANT ALL ON public.reels_messages TO service_role;
ALTER TABLE public.reels_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Only conversation participants read messages" ON public.reels_messages FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.reels_conversations c WHERE c.id = reels_messages.conversation_id AND auth.uid() IN (c.participant_a, c.participant_b))
);
CREATE POLICY "Participants send messages as themselves" ON public.reels_messages FOR INSERT TO authenticated WITH CHECK (
  sender_id = auth.uid() AND EXISTS (SELECT 1 FROM public.reels_conversations c WHERE c.id = reels_messages.conversation_id AND auth.uid() IN (c.participant_a, c.participant_b))
);
CREATE POLICY "Recipients mark messages read" ON public.reels_messages FOR UPDATE TO authenticated USING (
  sender_id <> auth.uid() AND EXISTS (SELECT 1 FROM public.reels_conversations c WHERE c.id = reels_messages.conversation_id AND auth.uid() IN (c.participant_a, c.participant_b))
) WITH CHECK (
  sender_id <> auth.uid() AND EXISTS (SELECT 1 FROM public.reels_conversations c WHERE c.id = reels_messages.conversation_id AND auth.uid() IN (c.participant_a, c.participant_b))
);

CREATE TABLE public.reels_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id uuid NOT NULL,
  actor_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('follow', 'like', 'comment', 'message')),
  entity_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz
);
GRANT SELECT ON public.reels_notifications TO authenticated;
GRANT UPDATE (read_at) ON public.reels_notifications TO authenticated;
GRANT ALL ON public.reels_notifications TO service_role;
ALTER TABLE public.reels_notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view their Reels notifications" ON public.reels_notifications FOR SELECT TO authenticated USING (recipient_id = auth.uid());
CREATE POLICY "Users read their Reels notifications" ON public.reels_notifications FOR UPDATE TO authenticated USING (recipient_id = auth.uid()) WITH CHECK (recipient_id = auth.uid());

CREATE TABLE public.reels_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL,
  target_type text NOT NULL CHECK (target_type IN ('video', 'profile', 'comment')),
  target_id uuid NOT NULL,
  reason text NOT NULL CHECK (char_length(reason) BETWEEN 3 AND 500),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewed', 'dismissed')),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.reels_reports TO authenticated;
GRANT ALL ON public.reels_reports TO service_role;
ALTER TABLE public.reels_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view only their own content reports" ON public.reels_reports FOR SELECT TO authenticated USING (reporter_id = auth.uid());
CREATE POLICY "Users submit reports as themselves" ON public.reels_reports FOR INSERT TO authenticated WITH CHECK (reporter_id = auth.uid());

CREATE INDEX reels_messages_conversation_idx ON public.reels_messages (conversation_id, created_at);
CREATE INDEX reels_notifications_recipient_idx ON public.reels_notifications (recipient_id, created_at DESC);