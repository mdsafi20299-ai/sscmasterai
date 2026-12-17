CREATE OR REPLACE FUNCTION public.admin_save_school_section(_book_id text, _title text, _type text, _source text, _parent uuid DEFAULT NULL, _text text DEFAULT '', _published boolean DEFAULT false, _verified boolean DEFAULT false, _order integer DEFAULT 0) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$ BEGIN
IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'Super Admin required' USING ERRCODE='42501'; END IF;
RETURN public.admin_upsert_school_section(_book_id=>_book_id,_title=>_title,_type=>_type,_source=>_source,_parent=>_parent,_text=>_text,_published=>_published,_verified=>_verified,_order=>_order);
END; $$;
CREATE OR REPLACE FUNCTION public.invalidate_changed_chapter_topics() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
IF OLD.section_type='chapter' AND (NEW.title IS DISTINCT FROM OLD.title OR NEW.source_url IS DISTINCT FROM OLD.source_url OR NEW.page_start IS DISTINCT FROM OLD.page_start) THEN UPDATE public.school_book_sections SET published=false,verified=false WHERE parent_id=NEW.id; END IF; RETURN NEW;
END; $$;
CREATE TRIGGER invalidate_changed_chapter_topics AFTER UPDATE OF title,source_url,page_start ON public.school_book_sections FOR EACH ROW EXECUTE FUNCTION public.invalidate_changed_chapter_topics();
REVOKE ALL ON FUNCTION public.invalidate_changed_chapter_topics() FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.admin_save_school_section(text,text,text,text,uuid,text,boolean,boolean,integer) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_save_school_section(text,text,text,text,uuid,text,boolean,boolean,integer) TO authenticated;