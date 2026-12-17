CREATE OR REPLACE FUNCTION public.admin_upsert_school_book(_id text, _title text, _classes smallint[], _education_type text, _edition integer, _source text, _read_url text DEFAULT NULL, _published boolean DEFAULT false, _verified boolean DEFAULT false) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE old_row public.school_books; BEGIN
IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'Super Admin required' USING ERRCODE='42501'; END IF;
IF _id IS NULL OR _id !~ '^[a-z0-9][a-z0-9-]{0,119}$' OR _title IS NULL OR length(btrim(_title)) NOT BETWEEN 1 AND 200 OR _source IS NULL OR _source !~ '^https://[^ /]+' OR (_read_url IS NOT NULL AND _read_url !~ '^https://[^ /]+') OR _classes IS NULL OR cardinality(_classes)=0 OR NOT (_classes <@ ARRAY[1,2,3,4,5,6,7,8,9,10]::smallint[]) OR array_position(_classes,NULL) IS NOT NULL OR _education_type IS NULL OR _education_type NOT IN ('school','madrasa') OR _edition IS NULL OR _edition NOT BETWEEN 2000 AND 2100 OR _published IS NULL OR _verified IS NULL THEN RAISE EXCEPTION 'Valid book, class and HTTPS source required'; END IF;
IF _published AND NOT _verified THEN RAISE EXCEPTION 'Verify official book before publishing'; END IF;
SELECT * INTO old_row FROM public.school_books WHERE id=_id FOR UPDATE;
IF FOUND AND (old_row.title IS DISTINCT FROM btrim(_title) OR old_row.classes IS DISTINCT FROM _classes OR old_row.education_type IS DISTINCT FROM _education_type OR old_row.edition IS DISTINCT FROM _edition OR old_row.source_url IS DISTINCT FROM _source) THEN
UPDATE public.school_book_sections SET verified=false,published=false WHERE book_id=_id;
DELETE FROM public.book_chapter_notes WHERE section_id IN (SELECT id FROM public.school_book_sections WHERE book_id=_id);
END IF;
INSERT INTO public.school_books(id,title,classes,education_type,edition,source_url,read_url,published,verified_at) VALUES(_id,btrim(_title),_classes,_education_type,_edition,_source,NULLIF(_read_url,''),_published,CASE WHEN _verified THEN now() ELSE NULL END) ON CONFLICT(id) DO UPDATE SET title=excluded.title,classes=excluded.classes,education_type=excluded.education_type,edition=excluded.edition,source_url=excluded.source_url,read_url=excluded.read_url,published=excluded.published,verified_at=excluded.verified_at;
INSERT INTO public.admin_audit_logs(actor_user_id,action,resource_type,resource_id,details) VALUES(auth.uid(),'school_book_save','school_books',_id,jsonb_build_object('title',btrim(_title),'published',_published,'verified',_verified)); RETURN _id; END; $$;
CREATE OR REPLACE FUNCTION public.admin_upsert_school_section(_book_id text, _title text, _type text, _source text, _id uuid DEFAULT NULL, _parent uuid DEFAULT NULL, _page integer DEFAULT NULL, _text text DEFAULT '', _published boolean DEFAULT false, _verified boolean DEFAULT false, _order integer DEFAULT 0) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE result uuid; old_parent uuid; BEGIN
IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'Super Admin required' USING ERRCODE='42501'; END IF;
IF _title IS NULL OR length(btrim(_title)) NOT BETWEEN 1 AND 300 OR _source IS NULL OR _source !~ '^https://[^ /]+' OR _type IS NULL OR _type NOT IN ('chapter','topic') OR _published IS NULL OR _verified IS NULL OR (_page IS NOT NULL AND _page NOT BETWEEN 1 AND 5000) OR _order IS NULL OR _order < 0 THEN RAISE EXCEPTION 'Valid section and HTTPS source required'; END IF;
IF NOT EXISTS(SELECT 1 FROM public.school_books WHERE id=_book_id) THEN RAISE EXCEPTION 'Book not found'; END IF;
IF _published AND (NOT _verified OR _page IS NULL) THEN RAISE EXCEPTION 'Verify PDF and printed page before publishing'; END IF;
IF _type='topic' AND NOT EXISTS(SELECT 1 FROM public.school_book_sections WHERE id=_parent AND book_id=_book_id AND section_type='chapter' AND (NOT _published OR (published AND verified))) THEN RAISE EXCEPTION 'Topic requires a chapter of the same book; publish its parent first'; END IF;
IF _id IS NOT NULL THEN
SELECT parent_id INTO old_parent FROM public.school_book_sections WHERE id=_id AND book_id=_book_id AND section_type=_type FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Section not found or type changed'; END IF;
UPDATE public.school_book_sections SET title=btrim(_title),source_url=_source,parent_id=CASE WHEN _type='topic' THEN _parent ELSE NULL END,page_start=_page,lesson_text=_text,published=_published,verified=_verified,sort_order=_order WHERE id=_id;
result:=_id;
IF _type='chapter' AND (NOT _published OR NOT _verified) THEN UPDATE public.school_book_sections SET published=false WHERE parent_id=_id; END IF;
ELSE
INSERT INTO public.school_book_sections(book_id,title,section_type,source_url,parent_id,page_start,lesson_text,published,verified,sort_order) VALUES(_book_id,btrim(_title),_type,_source,CASE WHEN _type='topic' THEN _parent ELSE NULL END,_page,_text,_published,_verified,_order) RETURNING id INTO result;
END IF;
DELETE FROM public.book_chapter_notes WHERE section_id=result OR section_id=_parent OR section_id=old_parent;
INSERT INTO public.admin_audit_logs(actor_user_id,action,resource_type,resource_id,details) VALUES(auth.uid(),'school_section_save','school_book_sections',result::text,jsonb_build_object('book_id',_book_id,'page',_page,'verified',_verified,'published',_published)); RETURN result; END; $$;
CREATE OR REPLACE FUNCTION public.admin_archive_school_item(_book_id text, _section_id uuid DEFAULT NULL) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'Super Admin required' USING ERRCODE='42501'; END IF;
IF _section_id IS NULL THEN UPDATE public.school_books SET published=false WHERE id=_book_id; ELSE UPDATE public.school_book_sections SET published=false WHERE book_id=_book_id AND (id=_section_id OR parent_id=_section_id); END IF;
IF NOT FOUND THEN RAISE EXCEPTION 'Book or section not found'; END IF;
INSERT INTO public.admin_audit_logs(actor_user_id,action,resource_type,resource_id,details) VALUES(auth.uid(),'school_item_archive',CASE WHEN _section_id IS NULL THEN 'school_books' ELSE 'school_book_sections' END,COALESCE(_section_id::text,_book_id),jsonb_build_object('book_id',_book_id,'reversible',true)); END; $$;
REVOKE ALL ON FUNCTION public.admin_upsert_school_book(text,text,smallint[],text,integer,text,text,boolean,boolean),public.admin_upsert_school_section(text,text,text,text,uuid,uuid,integer,text,boolean,boolean,integer),public.admin_archive_school_item(text,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_upsert_school_book(text,text,smallint[],text,integer,text,text,boolean,boolean),public.admin_upsert_school_section(text,text,text,text,uuid,uuid,integer,text,boolean,boolean,integer),public.admin_archive_school_item(text,uuid) TO authenticated;