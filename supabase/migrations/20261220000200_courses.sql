-- Courses: recorded lessons and downloadable materials. Students see a course's
-- lessons and files once enrolled. Paid enrolment arrives with payments; until then
-- free courses are self-enrol and Tila can enrol anyone by hand.

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) > 0),
  summary text,
  price_cents int check (price_cents is null or price_cents >= 0), -- null = free
  currency text not null default 'NPR',
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  position int not null default 0,
  title text not null check (length(trim(title)) > 0),
  body text,
  video_url text check (video_url is null or video_url ~ '^https://'),
  created_at timestamptz not null default now()
);
create index lessons_course_position_idx on public.lessons (course_id, position);

create table public.materials (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  lesson_id uuid references public.lessons (id) on delete set null,
  title text not null,
  file_path text not null unique, -- storage object name in the "materials" bucket: <course_id>/<file>
  size_bytes bigint,
  created_at timestamptz not null default now(),
  check (split_part(file_path, '/', 1) = course_id::text)
);
create index materials_course_idx on public.materials (course_id);
create index materials_lesson_idx on public.materials (lesson_id);

create table public.enrollments (
  course_id uuid not null references public.courses (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (course_id, student_id)
);
create index enrollments_student_idx on public.enrollments (student_id);

create or replace function public.is_enrolled(p_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.enrollments
    where course_id = p_course_id and student_id = (select auth.uid())
  );
$$;

-- RLS --------------------------------------------------------------------

alter table public.courses enable row level security;
alter table public.lessons enable row level security;
alter table public.materials enable row level security;
alter table public.enrollments enable row level security;

create policy "Published courses are visible; admin sees all" on public.courses
  for select to authenticated using (published or (select public.is_admin()));
create policy "Admin manages courses" on public.courses
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Enrolled students read lessons; admin reads all" on public.lessons
  for select to authenticated
  using ((select public.is_admin()) or public.is_enrolled(course_id));
create policy "Admin manages lessons" on public.lessons
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Enrolled students read materials; admin reads all" on public.materials
  for select to authenticated
  using ((select public.is_admin()) or public.is_enrolled(course_id));
create policy "Admin manages materials" on public.materials
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Students read own enrollments; admin reads all" on public.enrollments
  for select to authenticated
  using (student_id = (select auth.uid()) or (select public.is_admin()));
create policy "Admin manages enrollments" on public.enrollments
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

grant select, insert, update, delete on public.courses, public.lessons, public.materials, public.enrollments to authenticated;

-- Lesson count per published course, for the catalogue (students can't read
-- lessons before enrolling).
create or replace function public.course_lesson_counts()
returns table (course_id uuid, lessons int)
language sql
stable
security definer
set search_path = ''
as $$
  select l.course_id, count(*)::int
  from public.lessons l
  join public.courses c on c.id = l.course_id
  where c.published or (select public.is_admin())
  group by l.course_id;
$$;
revoke execute on function public.course_lesson_counts() from public, anon;
grant execute on function public.course_lesson_counts() to authenticated;

-- Self-enrol in a free, published course.
create or replace function public.enroll_free(p_course_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in to enroll' using errcode = '28000';
  end if;
  if not exists (
    select 1 from public.courses where id = p_course_id and published and price_cents is null
  ) then
    raise exception 'This course can''t be joined for free' using errcode = 'P0001';
  end if;
  insert into public.enrollments (course_id, student_id)
  values (p_course_id, auth.uid())
  on conflict do nothing;
end;
$$;
revoke execute on function public.enroll_free(uuid) from public, anon;
grant execute on function public.enroll_free(uuid) to authenticated;

-- Storage: private bucket, objects stored as <course_id>/<file>. ------------

insert into storage.buckets (id, name, public, file_size_limit)
values ('materials', 'materials', false, 104857600) -- 100 MB
on conflict (id) do nothing;

create policy "Admin manages material files" on storage.objects
  for all to authenticated
  using (bucket_id = 'materials' and (select public.is_admin()))
  with check (bucket_id = 'materials' and (select public.is_admin()));

create policy "Enrolled students read material files" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'materials'
    and public.is_enrolled(((storage.foldername(name))[1])::uuid)
  );
