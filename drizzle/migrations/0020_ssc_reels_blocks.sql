CREATE TABLE public.reels_blocks (
  blocker_id uuid NOT NULL,
  blocked_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT reels_blocks_distinct CHECK (blocker_id <> blocked_id),
  CONSTRAINT reels_blocks_pair_unique UNIQUE (blocker_id, blocked_id)
);
GRANT SELECT, INSERT, DELETE ON public.reels_blocks TO authenticated;
GRANT ALL ON public.reels_blocks TO service_role;
ALTER TABLE public.reels_blocks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Only involved users can see a block record" ON public.reels_blocks FOR SELECT TO authenticated USING (auth.uid() IN (blocker_id, blocked_id));
CREATE POLICY "Users block someone as themselves" ON public.reels_blocks FOR INSERT TO authenticated WITH CHECK (blocker_id = auth.uid());
CREATE POLICY "Users remove blocks they created" ON public.reels_blocks FOR DELETE TO authenticated USING (blocker_id = auth.uid());

ALTER POLICY "Only participants view conversations" ON public.reels_conversations USING (
  auth.uid() IN (participant_a, participant_b) AND NOT EXISTS (
    SELECT 1 FROM public.reels_blocks b
    WHERE (b.blocker_id = auth.uid() AND b.blocked_id = CASE WHEN auth.uid() = participant_a THEN participant_b ELSE participant_a END)
       OR (b.blocked_id = auth.uid() AND b.blocker_id = CASE WHEN auth.uid() = participant_a THEN participant_b ELSE participant_a END)
  )
);
ALTER POLICY "Users start conversations as a participant" ON public.reels_conversations WITH CHECK (
  auth.uid() IN (participant_a, participant_b) AND NOT EXISTS (
    SELECT 1 FROM public.reels_blocks b
    WHERE (b.blocker_id = auth.uid() AND b.blocked_id = CASE WHEN auth.uid() = participant_a THEN participant_b ELSE participant_a END)
       OR (b.blocked_id = auth.uid() AND b.blocker_id = CASE WHEN auth.uid() = participant_a THEN participant_b ELSE participant_a END)
  )
);
ALTER POLICY "Only conversation participants read messages" ON public.reels_messages USING (
  EXISTS (
    SELECT 1 FROM public.reels_conversations c
    WHERE c.id = reels_messages.conversation_id AND auth.uid() IN (c.participant_a, c.participant_b)
      AND NOT EXISTS (
        SELECT 1 FROM public.reels_blocks b
        WHERE (b.blocker_id = auth.uid() AND b.blocked_id = CASE WHEN auth.uid() = c.participant_a THEN c.participant_b ELSE c.participant_a END)
           OR (b.blocked_id = auth.uid() AND b.blocker_id = CASE WHEN auth.uid() = c.participant_a THEN c.participant_b ELSE c.participant_a END)
      )
  )
);
ALTER POLICY "Participants send messages as themselves" ON public.reels_messages WITH CHECK (
  sender_id = auth.uid() AND EXISTS (
    SELECT 1 FROM public.reels_conversations c
    WHERE c.id = reels_messages.conversation_id AND auth.uid() IN (c.participant_a, c.participant_b)
      AND NOT EXISTS (
        SELECT 1 FROM public.reels_blocks b
        WHERE (b.blocker_id = auth.uid() AND b.blocked_id = CASE WHEN auth.uid() = c.participant_a THEN c.participant_b ELSE c.participant_a END)
           OR (b.blocked_id = auth.uid() AND b.blocker_id = CASE WHEN auth.uid() = c.participant_a THEN c.participant_b ELSE c.participant_a END)
      )
  )
);