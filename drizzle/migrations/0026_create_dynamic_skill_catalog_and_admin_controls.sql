CREATE TABLE public.skill_catalog (
  skill_id text PRIMARY KEY,
  name text NOT NULL,
  category text NOT NULL,
  category_key text NOT NULL,
  icon text NOT NULL DEFAULT '📘',
  description text NOT NULL DEFAULT '',
  learning_level text NOT NULL DEFAULT 'beginner',
  workspace_kind text NOT NULL DEFAULT 'planner',
  workspace_label text NOT NULL DEFAULT 'Project Planner',
  workspace_profile jsonb NOT NULL DEFAULT '{}'::jsonb,
  lessons jsonb NOT NULL DEFAULT '[]'::jsonb,
  practice_tasks jsonb NOT NULL DEFAULT '[]'::jsonb,
  published boolean NOT NULL DEFAULT false,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT skill_catalog_learning_level_valid CHECK (learning_level IN ('beginner','intermediate','advanced')),
  CONSTRAINT skill_catalog_workspace_kind_valid CHECK (workspace_kind IN ('code','design','content','finance','cyber','media','research','prompt','planner')),
  CONSTRAINT skill_catalog_workspace_profile_object CHECK (jsonb_typeof(workspace_profile) = 'object'),
  CONSTRAINT skill_catalog_lessons_array CHECK (jsonb_typeof(lessons) = 'array'),
  CONSTRAINT skill_catalog_practice_tasks_array CHECK (jsonb_typeof(practice_tasks) = 'array')
);
GRANT SELECT ON public.skill_catalog TO anon, authenticated;
GRANT ALL ON public.skill_catalog TO service_role;
ALTER TABLE public.skill_catalog ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read published Skill catalog entries"
  ON public.skill_catalog FOR SELECT TO anon, authenticated USING (published IS TRUE);
CREATE POLICY "Super Admins can read all Skill catalog entries"
  ON public.skill_catalog FOR SELECT TO authenticated USING (public.is_super_admin());

ALTER TABLE public.skill_progress ADD COLUMN IF NOT EXISTS learning_seconds integer NOT NULL DEFAULT 0;

INSERT INTO public.skill_catalog (skill_id, name, category, category_key, icon, description, learning_level, workspace_kind, workspace_label, published)
SELECT seed.skill_id, seed.name, seed.category, seed.category_key, seed.icon,
  seed.name || ' শেখা, অনুশীলন ও বাস্তব প্রকল্প তৈরির পথ।', 'beginner', seed.workspace_kind,
  CASE seed.workspace_kind
    WHEN 'code' THEN 'Code Lab'
    WHEN 'design' THEN 'Design Board'
    WHEN 'content' THEN 'Content Studio'
    WHEN 'finance' THEN 'Practice Ledger'
    WHEN 'cyber' THEN 'Safety Lab'
    WHEN 'media' THEN 'Media Storyboard'
    WHEN 'research' THEN 'Research Desk'
    WHEN 'prompt' THEN 'Prompt Workshop'
    ELSE 'Project Planner'
  END, true
FROM (VALUES
  ('ai-expert-learning','AI Expert Learning','AI & Technology','ai_technology','📚','prompt'),
  ('ai-engineering','AI Engineering','AI & Technology','ai_technology','🧠','code'),
  ('prompt-engineering','Prompt Engineering','AI & Technology','ai_technology','✍️','prompt'),
  ('ai-automation','AI Automation','AI & Technology','ai_technology','⚙️','planner'),
  ('ai-agent-development','AI Agent Development','AI & Technology','ai_technology','🤖','code'),
  ('machine-learning-basics','Machine Learning Basics','AI & Technology','ai_technology','📈','research'),
  ('data-science','Data Science','AI & Technology','ai_technology','📊','research'),
  ('software-development','Software Development','AI & Technology','ai_technology','💻','code'),
  ('web-development','Web Development','AI & Technology','ai_technology','🌐','code'),
  ('app-development','App Development','AI & Technology','ai_technology','📱','code'),
  ('game-development','Game Development','AI & Technology','ai_technology','🎮','code'),
  ('programming','Programming','AI & Technology','ai_technology','⌨️','code'),
  ('digital-marketing','Digital Marketing','Digital Marketing','digital_marketing','📣','planner'),
  ('affiliate-marketing','Affiliate Marketing','Digital Marketing','digital_marketing','🔗','planner'),
  ('social-media-marketing','Social Media Marketing','Digital Marketing','digital_marketing','💬','content'),
  ('facebook-marketing','Facebook Marketing','Digital Marketing','digital_marketing','📘','content'),
  ('google-marketing','Google Marketing','Digital Marketing','digital_marketing','🔎','research'),
  ('seo','SEO','Digital Marketing','digital_marketing','🌱','research'),
  ('content-marketing','Content Marketing','Digital Marketing','digital_marketing','📝','content'),
  ('email-marketing','Email Marketing','Digital Marketing','digital_marketing','✉️','content'),
  ('ads-marketing','Ads Marketing','Digital Marketing','digital_marketing','📢','planner'),
  ('marketing-strategy','Marketing Strategy','Digital Marketing','digital_marketing','🧭','planner'),
  ('brand-marketing','Brand Marketing','Digital Marketing','digital_marketing','🏷️','content'),
  ('e-commerce-marketing','E-commerce Marketing','Digital Marketing','digital_marketing','🛍️','planner'),
  ('graphics-design','Graphics Design','Creative & Media','creative_media','🎨','design'),
  ('video-editing','Video Editing','Creative & Media','creative_media','🎬','media'),
  ('motion-graphics','Motion Graphics','Creative & Media','creative_media','✨','media'),
  ('3d-animation','3D Animation','Creative & Media','creative_media','🧊','design'),
  ('ui-ux-design','UI/UX Design','Creative & Media','creative_media','🖌️','design'),
  ('logo-design','Logo Design','Creative & Media','creative_media','🔷','design'),
  ('thumbnail-design','Thumbnail Design','Creative & Media','creative_media','🖼️','design'),
  ('photography','Photography','Creative & Media','creative_media','📷','media'),
  ('video-production','Video Production','Creative & Media','creative_media','🎥','media'),
  ('content-creation','Content Creation','Creative & Media','creative_media','✍️','content'),
  ('entrepreneurship','Entrepreneurship','Business & Entrepreneurship','business','🚀','planner'),
  ('business-management','Business Management','Business & Entrepreneurship','business','🏢','planner'),
  ('startup-development','Startup Development','Business & Entrepreneurship','business','🌱','planner'),
  ('freelancing','Freelancing','Business & Entrepreneurship','business','💼','planner'),
  ('e-commerce','E-commerce','Business & Entrepreneurship','business','🛒','finance'),
  ('business-strategy','Business Strategy','Business & Entrepreneurship','business','♟️','planner'),
  ('product-management','Product Management','Business & Entrepreneurship','business','📦','planner'),
  ('project-management','Project Management','Business & Entrepreneurship','business','🗂️','planner'),
  ('personal-branding','Personal Branding','Business & Entrepreneurship','business','🙋','content'),
  ('client-management','Client Management','Business & Entrepreneurship','business','🤝','content'),
  ('communication-skills','Communication Skills','Professional Skills','professional_skills','💬','content'),
  ('english-speaking','English Speaking','Professional Skills','professional_skills','🇬🇧','content'),
  ('professional-writing','Professional Writing','Professional Skills','professional_skills','🖋️','content'),
  ('presentation-skills','Presentation Skills','Professional Skills','professional_skills','🎤','content'),
  ('leadership','Leadership','Professional Skills','professional_skills','🧭','planner'),
  ('problem-solving','Problem Solving','Professional Skills','professional_skills','🧩','research'),
  ('critical-thinking','Critical Thinking','Professional Skills','professional_skills','🔍','research'),
  ('research-skills','Research Skills','Professional Skills','professional_skills','📚','research'),
  ('productivity','Productivity','Professional Skills','professional_skills','⏱️','planner'),
  ('career-development','Career Development','Professional Skills','professional_skills','🧑‍🎓','planner')
) AS seed(skill_id, name, category, category_key, icon, workspace_kind);

CREATE OR REPLACE FUNCTION public.admin_list_skill_catalog()
RETURNS TABLE (
  skill_id text, name text, category text, category_key text, icon text, description text,
  learning_level text, workspace_kind text, workspace_label text, workspace_profile jsonb,
  lessons jsonb, practice_tasks jsonb, published boolean, created_at timestamptz, updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_super_admin() THEN RAISE EXCEPTION 'Super Admin access required'; END IF;
  RETURN QUERY SELECT s.skill_id,s.name,s.category,s.category_key,s.icon,s.description,s.learning_level,s.workspace_kind,s.workspace_label,s.workspace_profile,s.lessons,s.practice_tasks,s.published,s.created_at,s.updated_at
    FROM public.skill_catalog s ORDER BY s.category,s.name;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_list_skill_catalog() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_list_skill_catalog() TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_upsert_skill_catalog(
  _skill_id text, _name text, _category text, _category_key text, _icon text, _description text,
  _learning_level text, _workspace_kind text, _workspace_label text, _workspace_profile jsonb,
  _lessons jsonb, _practice_tasks jsonb, _published boolean
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_admin uuid := auth.uid();
  v_id text := lower(btrim(COALESCE(_skill_id,'')));
  v_name text := btrim(COALESCE(_name,''));
BEGIN
  IF v_admin IS NULL OR NOT public.is_super_admin() THEN RAISE EXCEPTION 'Super Admin access required'; END IF;
  IF v_id !~ '^[a-z0-9]+(-[a-z0-9]+)*$' OR char_length(v_id) > 80 OR char_length(v_name) < 2 OR char_length(v_name) > 120
    OR char_length(COALESCE(_category,'')) < 2 OR char_length(COALESCE(_category,'')) > 80
    OR char_length(COALESCE(_category_key,'')) < 1 OR char_length(COALESCE(_category_key,'')) > 60
    OR char_length(COALESCE(_icon,'')) > 40 OR char_length(COALESCE(_description,'')) > 1500
    OR char_length(COALESCE(_workspace_label,'')) > 120 THEN RAISE EXCEPTION 'invalid_skill_fields'; END IF;
  IF _learning_level NOT IN ('beginner','intermediate','advanced') OR _workspace_kind NOT IN ('code','design','content','finance','cyber','media','research','prompt','planner') THEN RAISE EXCEPTION 'invalid_skill_configuration'; END IF;
  IF _workspace_profile IS NULL OR jsonb_typeof(_workspace_profile) <> 'object'
    OR _lessons IS NULL OR jsonb_typeof(_lessons) <> 'array' OR jsonb_array_length(_lessons) > 100
    OR _practice_tasks IS NULL OR jsonb_typeof(_practice_tasks) <> 'array' OR jsonb_array_length(_practice_tasks) > 100 THEN RAISE EXCEPTION 'invalid_skill_content'; END IF;

  INSERT INTO public.skill_catalog (skill_id,name,category,category_key,icon,description,learning_level,workspace_kind,workspace_label,workspace_profile,lessons,practice_tasks,published,created_by)
    VALUES (v_id,v_name,btrim(_category),btrim(_category_key),COALESCE(NULLIF(btrim(_icon),''),'📘'),COALESCE(btrim(_description),''),_learning_level,_workspace_kind,btrim(_workspace_label),_workspace_profile,_lessons,_practice_tasks,COALESCE(_published,false),v_admin)
    ON CONFLICT (skill_id) DO UPDATE SET
      name=EXCLUDED.name,category=EXCLUDED.category,category_key=EXCLUDED.category_key,icon=EXCLUDED.icon,description=EXCLUDED.description,
      learning_level=EXCLUDED.learning_level,workspace_kind=EXCLUDED.workspace_kind,workspace_label=EXCLUDED.workspace_label,
      workspace_profile=EXCLUDED.workspace_profile,lessons=EXCLUDED.lessons,practice_tasks=EXCLUDED.practice_tasks,published=EXCLUDED.published,updated_at=now();
  INSERT INTO public.admin_audit_logs (actor_user_id,action,resource_type,resource_id,reason,details)
    VALUES (v_admin,CASE WHEN COALESCE(_published,false) THEN 'skill_catalog.publish_or_update' ELSE 'skill_catalog.save_draft' END,'skill_catalog',v_id,'Super Admin managed Skill catalog content',jsonb_build_object('name',v_name,'category',_category,'published',COALESCE(_published,false)));
  RETURN v_id;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_upsert_skill_catalog(text,text,text,text,text,text,text,text,text,jsonb,jsonb,jsonb,boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_upsert_skill_catalog(text,text,text,text,text,text,text,text,text,jsonb,jsonb,jsonb,boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_delete_skill_catalog(_skill_id text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_admin uuid := auth.uid();
  v_name text;
BEGIN
  IF v_admin IS NULL OR NOT public.is_super_admin() THEN RAISE EXCEPTION 'Super Admin access required'; END IF;
  DELETE FROM public.skill_catalog WHERE skill_id = lower(btrim(COALESCE(_skill_id,''))) RETURNING name INTO v_name;
  IF v_name IS NULL THEN RAISE EXCEPTION 'skill_not_found'; END IF;
  INSERT INTO public.admin_audit_logs (actor_user_id,action,resource_type,resource_id,reason,details)
    VALUES (v_admin,'skill_catalog.delete','skill_catalog',lower(btrim(_skill_id)),'Super Admin deleted a Skill catalog entry',jsonb_build_object('name',v_name));
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_delete_skill_catalog(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_delete_skill_catalog(text) TO authenticated;