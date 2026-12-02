ALTER TABLE public.reels_conversations ADD COLUMN request_status text NOT NULL DEFAULT 'accepted' CHECK (request_status IN ('pending', 'accepted', 'declined'));
ALTER TABLE public.reels_conversations ADD COLUMN created_by uuid;
GRANT UPDATE (request_status) ON public.reels_conversations TO authenticated;

ALTER POLICY "Users start conversations as a participant" ON public.reels_conversations WITH CHECK (
  auth.uid() IN (participant_a, participant_b)
  AND created_by = auth.uid()
  AND request_status = 'pending'
  AND NOT EXISTS (
    SELECT 1 FROM public.reels_blocks b
    WHERE (b.blocker_id = auth.uid() AND b.blocked_id = CASE WHEN auth.uid() = participant_a THEN participant_b ELSE participant_a END)
       OR (b.blocked_id = auth.uid() AND b.blocker_id = CASE WHEN auth.uid() = participant_a THEN participant_b ELSE participant_a END)
  )
);
CREATE POLICY "Recipients accept or decline message requests" ON public.reels_conversations FOR UPDATE TO authenticated USING (
  request_status = 'pending' AND created_by <> auth.uid() AND auth.uid() IN (participant_a, participant_b)
) WITH CHECK (
  created_by <> auth.uid() AND auth.uid() IN (participant_a, participant_b) AND request_status IN ('accepted', 'declined')
);

ALTER POLICY "Participants send messages as themselves" ON public.reels_messages WITH CHECK (
  sender_id = auth.uid() AND EXISTS (
    SELECT 1 FROM public.reels_conversations c
    WHERE c.id = reels_messages.conversation_id AND auth.uid() IN (c.participant_a, c.participant_b)
      AND (c.request_status = 'accepted' OR c.created_by = auth.uid())
      AND NOT EXISTS (
        SELECT 1 FROM public.reels_blocks b
        WHERE (b.blocker_id = auth.uid() AND b.blocked_id = CASE WHEN auth.uid() = c.participant_a THEN c.participant_b ELSE c.participant_a END)
           OR (b.blocked_id = auth.uid() AND b.blocker_id = CASE WHEN auth.uid() = c.participant_a THEN c.participant_b ELSE c.participant_a END)
      )
  )
);