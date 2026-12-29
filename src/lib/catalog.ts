import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";

export type CatalogCourse = {
  id: string;
  title: string;
  summary: string | null;
  price_cents: number | null;
  currency: string;
  lessons: number;
};

export type OutlineLesson = { lesson_position: number; title: string; has_video: boolean };

// The catalog is the same for every visitor, so it's read without cookies and cached.
// Admin course and lesson changes call updateTag("catalog").
function anon() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function getCatalog(): Promise<CatalogCourse[]> {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");
  const { data } = await anon().rpc("catalog_courses");
  return (data ?? []) as CatalogCourse[];
}

export async function getOutline(courseId: string): Promise<OutlineLesson[]> {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");
  const { data } = await anon().rpc("catalog_outline", { p_course_id: courseId });
  return (data ?? []) as OutlineLesson[];
}
