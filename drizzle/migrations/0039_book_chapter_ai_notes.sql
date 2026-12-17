CREATE TABLE public.book_chapter_notes (
  section_id uuid PRIMARY KEY REFERENCES public.school_book_sections(id) ON DELETE CASCADE,
  note text NOT NULL CHECK (char_length(note) BETWEEN 40 AND 6000),
  model text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.book_chapter_notes TO service_role;
ALTER TABLE public.book_chapter_notes ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.book_chapter_notes IS 'AI-written study note per verified chapter; service-role only, served by the chapter-note function after a class-scoped read.';