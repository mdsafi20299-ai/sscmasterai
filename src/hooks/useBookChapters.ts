import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { resolveBookChapters, type SectionRow } from "@/lib/bookChapters";

export function useBookChapters(book: { id: string; title: string; education_type?: string | null } | null | undefined, studentClass: number | null | undefined) {
  const query = useQuery({
    queryKey: ["book-chapters", book?.id ?? ""],
    enabled: Boolean(book?.id),
    queryFn: async () => {
      const { data, error } = await supabase.from("school_book_sections").select("id,parent_id,title,section_type,sort_order,lesson_text").eq("book_id", book!.id).eq("verified", true).eq("published", true).order("sort_order");
      if (error) throw error;
      return (data ?? []) as SectionRow[];
    },
  });
  const resolved = book ? resolveBookChapters(book.title, studentClass, query.data ?? [], book.education_type) : { chapters: [], source: "none" as const };
  return { ...resolved, loading: query.isLoading, error: query.isError };
}
