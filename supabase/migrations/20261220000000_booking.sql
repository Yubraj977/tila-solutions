-- Booking: Tila's weekly availability, blocked days, and student bookings.
-- Open slots are generated from the weekly rules; students book through book_slot(),
-- which checks the slot is real, open, in the future and not full.

create type public.class_kind as enum ('one_to_one', 'group');
create type public.booking_status as enum ('confirmed', 'cancelled');

-- Single-row settings for the teacher.
create table public.teacher_settings (
  id boolean primary key default true check (id),
  timezone text not null default 'Asia/Kathmandu',
  meeting_url text,
  min_notice_hours int not null default 12 check (min_notice_hours >= 0),
  booking_window_days int not null default 21 check (booking_window_days between 1 and 90),
  updated_at timestamptz not null default now()
);
insert into public.teacher_settings default values;

-- Weekly recurring availability, in the teacher's local time.
create table public.availability_rules (
  id bigint generated always as identity primary key,
  weekday smallint not null check (weekday between 0 and 6), -- 0 = Sunday
  start_time time not null,
  end_time time not null,
  kind public.class_kind not null,
  slot_minutes int not null default 60 check (slot_minutes between 15 and 240),
  capacity int not null default 1 check (capacity between 1 and 100),
  title text,
  created_at timestamptz not null default now(),
  check (end_time > start_time),
  check (kind = 'group' or capacity = 1)
);

-- Days Tila is away; no slots are offered on them.
create table public.blocked_days (
  day date primary key,
  reason text
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  kind public.class_kind not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status public.booking_status not null default 'confirmed',
  title text,
  meeting_url text,
  student_note text,
  created_at timestamptz not null default now(),
  cancelled_at timestamptz,
  check (ends_at > starts_at)
);

create index bookings_student_starts_idx on public.bookings (student_id, starts_at);
create index bookings_confirmed_starts_idx on public.bookings (starts_at) where status = 'confirmed';
-- A student can hold a given slot once.
create unique index bookings_one_per_student_slot
  on public.bookings (student_id, starts_at) where status = 'confirmed';

-- RLS --------------------------------------------------------------------

alter table public.teacher_settings enable row level security;
alter table public.availability_rules enable row level security;
alter table public.blocked_days enable row level security;
alter table public.bookings enable row level security;

create policy "Anyone signed in reads settings" on public.teacher_settings
  for select to authenticated using (true);
create policy "Admin updates settings" on public.teacher_settings
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Anyone signed in reads rules" on public.availability_rules
  for select to authenticated using (true);
create policy "Admin manages rules" on public.availability_rules
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Anyone signed in reads blocked days" on public.blocked_days
  for select to authenticated using (true);
create policy "Admin manages blocked days" on public.blocked_days
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Students see their own bookings; admin sees and edits all. Students create and
-- cancel only through the functions below, so they get no insert/update policy.
create policy "Students read own bookings; admin reads all" on public.bookings
  for select to authenticated
  using (student_id = (select auth.uid()) or (select public.is_admin()));
create policy "Admin updates bookings" on public.bookings
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Slots -------------------------------------------------------------------

-- Every bookable slot between two dates (teacher's local dates), with spots left.
create or replace function public.open_slots(p_from date, p_to date)
returns table (
  kind public.class_kind,
  title text,
  starts_at timestamptz,
  ends_at timestamptz,
  capacity int,
  spots_left int
)
language sql
stable
security definer
set search_path = ''
as $$
  with s as (select * from public.teacher_settings where id),
  days as (
    select d::date as day
    from generate_series(p_from, least(p_to, p_from + 90), interval '1 day') d
  ),
  slots as (
    select r.kind, r.title, r.capacity,
      ((dy.day + t.local_start) at time zone s.timezone) as starts_at,
      ((dy.day + t.local_start + make_interval(mins => r.slot_minutes)) at time zone s.timezone) as ends_at,
      s.min_notice_hours, s.booking_window_days
    from days dy
    cross join s
    join public.availability_rules r on r.weekday = extract(dow from dy.day)
    cross join lateral (
      select r.start_time + make_interval(mins => n * r.slot_minutes) as local_start
      from generate_series(
        0,
        floor(extract(epoch from (r.end_time - r.start_time)) / 60 / r.slot_minutes)::int - 1
      ) n
    ) t
    where not exists (select 1 from public.blocked_days b where b.day = dy.day)
  )
  select sl.kind, sl.title, sl.starts_at, sl.ends_at, sl.capacity,
    sl.capacity - coalesce((
      select count(*)::int from public.bookings b
      where b.status = 'confirmed' and b.starts_at = sl.starts_at and b.kind = sl.kind
    ), 0) as spots_left
  from slots sl
  where sl.starts_at >= now() + make_interval(hours => sl.min_notice_hours)
    and sl.starts_at < now() + make_interval(days => sl.booking_window_days)
    -- Tila can't teach two things at once: hide a slot that overlaps a booking of the other kind.
    and not exists (
      select 1 from public.bookings b
      where b.status = 'confirmed' and b.kind <> sl.kind
        and tstzrange(b.starts_at, b.ends_at) && tstzrange(sl.starts_at, sl.ends_at)
    )
  order by sl.starts_at, sl.kind;
$$;

revoke execute on function public.open_slots(date, date) from public, anon;
grant execute on function public.open_slots(date, date) to authenticated;

-- Book a slot for the signed-in student.
create or replace function public.book_slot(p_kind public.class_kind, p_starts_at timestamptz, p_note text default null)
returns public.bookings
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_slot record;
  v_booking public.bookings;
begin
  if v_uid is null then
    raise exception 'Sign in to book a class' using errcode = '28000';
  end if;

  -- Serialise bookings for the same start time so capacity can't be oversold.
  perform pg_advisory_xact_lock(hashtextextended('booking:' || p_starts_at::text, 0));

  select * into v_slot
  from public.open_slots(
    (p_starts_at at time zone (select timezone from public.teacher_settings where id))::date,
    (p_starts_at at time zone (select timezone from public.teacher_settings where id))::date
  ) os
  where os.kind = p_kind and os.starts_at = p_starts_at;

  if not found then
    raise exception 'That time is no longer available' using errcode = 'P0001';
  end if;
  if v_slot.spots_left < 1 then
    raise exception 'That class is full' using errcode = 'P0001';
  end if;
  if exists (
    select 1 from public.bookings
    where student_id = v_uid and status = 'confirmed' and starts_at = p_starts_at
  ) then
    raise exception 'You have already booked this time' using errcode = 'P0001';
  end if;

  insert into public.bookings (student_id, kind, starts_at, ends_at, title, meeting_url, student_note)
  values (
    v_uid, p_kind, v_slot.starts_at, v_slot.ends_at, v_slot.title,
    (select meeting_url from public.teacher_settings where id),
    nullif(left(trim(p_note), 500), '')
  )
  returning * into v_booking;

  return v_booking;
end;
$$;

revoke execute on function public.book_slot(public.class_kind, timestamptz, text) from public, anon;
grant execute on function public.book_slot(public.class_kind, timestamptz, text) to authenticated;

-- Cancel one of the signed-in student's upcoming bookings (admin may cancel any).
create or replace function public.cancel_booking(p_booking_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.bookings
  set status = 'cancelled', cancelled_at = now()
  where id = p_booking_id
    and status = 'confirmed'
    and starts_at > now()
    and (student_id = (select auth.uid()) or (select public.is_admin()));

  if not found then
    raise exception 'That booking can''t be cancelled' using errcode = 'P0001';
  end if;
end;
$$;

revoke execute on function public.cancel_booking(uuid) from public, anon;
grant execute on function public.cancel_booking(uuid) to authenticated;
