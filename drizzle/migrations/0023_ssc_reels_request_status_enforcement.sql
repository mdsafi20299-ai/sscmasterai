ALTER POLICY "Participants send messages as themselves" ON public.reels_messages WITH CHECK (
  sender_id = auth.uid() AND EXISTS (
    SELECT 1 FROM public.reels_conversations c
    WHERE c.id = reels_messages.conversation_id AND auth.uid() IN (c.participant_a, c.participant_b)
      AND (c.request_status = 'accepted' OR (c.request_status = 'pending' AND c.created_by = auth.uid()))
      AND NOT EXISTS (
        SELECT 1 FROM public.reels_blocks b
        WHERE (b.blocker_id = auth.uid() AND b.blocked_id = CASE WHEN auth.uid() = c.participant_a THEN c.participant_b ELSE c.participant_a END)
           OR (b.blocked_id = auth.uid() AND b.blocker_id = CASE WHEN auth.uid() = c.participant_a THEN c.participant_b ELSE c.participant_a END)
      )
  )
);