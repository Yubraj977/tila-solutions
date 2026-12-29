-- Public course catalog: anyone (signed in or not) can see published courses and
-- their lesson titles. Lesson content, videos and files stay enrolled-only.

create or replace function public.catalog_courses()
returns table (id uuid, title text, summary text, price_cents int, currency text, lessons int)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.title, c.summary, c.price_cents, c.currency,
         (select count(*)::int from public.lessons l where l.course_id = c.id)
  from public.courses c
  where c.published
  order by c.created_at;
$$;

create or replace function public.catalog_outline(p_course_id uuid)
returns table (lesson_position int, title text, has_video boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select l.position, l.title, l.video_url is not null
  from public.lessons l
  join public.courses c on c.id = l.course_id
  where c.id = p_course_id and c.published
  order by l.position;
$$;

revoke execute on function public.catalog_courses() from public;
revoke execute on function public.catalog_outline(uuid) from public;
grant usage on schema public to anon;
grant execute on function public.catalog_courses() to anon, authenticated;
grant execute on function public.catalog_outline(uuid) to anon, authenticated;
