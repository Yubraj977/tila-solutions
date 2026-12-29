-- Lesson progress: a student ticks off lessons; Tila sees how far each student has got.

create table public.lesson_progress (
  student_id uuid not null references public.profiles (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (student_id, lesson_id)
);
create index lesson_progress_course_idx on public.lesson_progress (course_id, student_id);

alter table public.lesson_progress enable row level security;

create policy "Students read own progress; admin reads all" on public.lesson_progress
  for select to authenticated
  using (student_id = (select auth.uid()) or (select public.is_admin()));

-- Only for lessons of courses they're enrolled in, and the course_id must match the lesson.
create policy "Enrolled students mark lessons done" on public.lesson_progress
  for insert to authenticated
  with check (
    student_id = (select auth.uid())
    and public.is_enrolled(course_id)
    and exists (select 1 from public.lessons l where l.id = lesson_id and l.course_id = lesson_progress.course_id)
  );

create policy "Students unmark own lessons" on public.lesson_progress
  for delete to authenticated
  using (student_id = (select auth.uid()));

grant select, insert, delete on public.lesson_progress to authenticated;
