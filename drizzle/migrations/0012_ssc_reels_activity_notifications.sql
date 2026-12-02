CREATE OR REPLACE FUNCTION public.notify_reels_activity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_user uuid;
  actor_user uuid;
  notification_kind text;
  notification_entity uuid;
BEGIN
  IF TG_TABLE_NAME = 'reels_followers' THEN
    target_user := NEW.followed_id;
    actor_user := NEW.follower_id;
    notification_kind := 'follow';
    notification_entity := NEW.id;
  ELSIF TG_TABLE_NAME = 'reels_likes' THEN
    SELECT user_id INTO target_user FROM public.reels_videos WHERE id = NEW.video_id;
    actor_user := NEW.user_id;
    notification_kind := 'like';
    notification_entity := NEW.video_id;
  ELSIF TG_TABLE_NAME = 'reels_comments' THEN
    SELECT user_id INTO target_user FROM public.reels_videos WHERE id = NEW.video_id;
    actor_user := NEW.user_id;
    notification_kind := 'comment';
    notification_entity := NEW.video_id;
  ELSIF TG_TABLE_NAME = 'reels_messages' THEN
    SELECT CASE WHEN NEW.sender_id = participant_a THEN participant_b ELSE participant_a END INTO target_user
    FROM public.reels_conversations WHERE id = NEW.conversation_id;
    actor_user := NEW.sender_id;
    notification_kind := 'message';
    notification_entity := NEW.conversation_id;
  END IF;
  IF target_user IS NOT NULL AND actor_user IS NOT NULL AND target_user <> actor_user THEN
    INSERT INTO public.reels_notifications (recipient_id, actor_id, kind, entity_id)
    VALUES (target_user, actor_user, notification_kind, notification_entity);
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.notify_reels_activity() FROM PUBLIC;
CREATE TRIGGER notify_reels_follow AFTER INSERT ON public.reels_followers FOR EACH ROW EXECUTE FUNCTION public.notify_reels_activity();
CREATE TRIGGER notify_reels_like AFTER INSERT ON public.reels_likes FOR EACH ROW EXECUTE FUNCTION public.notify_reels_activity();
CREATE TRIGGER notify_reels_comment AFTER INSERT ON public.reels_comments FOR EACH ROW EXECUTE FUNCTION public.notify_reels_activity();
CREATE TRIGGER notify_reels_message AFTER INSERT ON public.reels_messages FOR EACH ROW EXECUTE FUNCTION public.notify_reels_activity();