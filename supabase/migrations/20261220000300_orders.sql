-- Orders: a student buys a paid course. v1 is manual payment (bank transfer,
-- eSewa/Khalti to Tila's account): the student submits a reference, Tila approves,
-- and approval enrolls them. Gateways (Stripe/Khalti) will reuse this table.

create type public.order_status as enum ('pending', 'paid', 'rejected', 'cancelled');

alter table public.teacher_settings
  add column payment_instructions text;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete restrict,
  amount_cents int not null check (amount_cents >= 0),
  currency text not null,
  status public.order_status not null default 'pending',
  method text not null default 'manual',
  reference text check (reference is null or length(reference) <= 200),
  admin_note text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index orders_student_idx on public.orders (student_id, created_at desc);
create index orders_course_idx on public.orders (course_id);
create index orders_pending_idx on public.orders (created_at) where status = 'pending';
create unique index orders_one_pending_per_course
  on public.orders (student_id, course_id) where status = 'pending';

alter table public.orders enable row level security;

create policy "Students read own orders; admin reads all" on public.orders
  for select to authenticated
  using (student_id = (select auth.uid()) or (select public.is_admin()));
create policy "Admin updates orders" on public.orders
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

grant select, update on public.orders to authenticated;

-- Student submits a manual payment for a paid course.
create or replace function public.submit_course_payment(p_course_id uuid, p_reference text)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_course public.courses;
  v_order public.orders;
begin
  if v_uid is null then
    raise exception 'Sign in to buy a course' using errcode = '28000';
  end if;
  if length(trim(coalesce(p_reference, ''))) < 3 then
    raise exception 'Enter the transaction ID from your payment' using errcode = 'P0001';
  end if;

  select * into v_course from public.courses where id = p_course_id and published;
  if not found or v_course.price_cents is null then
    raise exception 'This course isn''t for sale' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.enrollments where course_id = p_course_id and student_id = v_uid) then
    raise exception 'You''re already enrolled in this course' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.orders where course_id = p_course_id and student_id = v_uid and status = 'pending') then
    raise exception 'Your payment for this course is already waiting for Tila to confirm' using errcode = 'P0001';
  end if;

  insert into public.orders (student_id, course_id, amount_cents, currency, reference)
  values (v_uid, p_course_id, v_course.price_cents, v_course.currency, left(trim(p_reference), 200))
  returning * into v_order;
  return v_order;
end;
$$;
revoke execute on function public.submit_course_payment(uuid, text) from public, anon;
grant execute on function public.submit_course_payment(uuid, text) to authenticated;

-- Admin approves or rejects a pending order; approval enrolls the student.
create or replace function public.review_order(p_order_id uuid, p_approve boolean, p_note text default null)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders;
begin
  if not public.is_admin() then
    raise exception 'Only Tila can review payments' using errcode = '42501';
  end if;

  update public.orders
  set status = case when p_approve then 'paid'::public.order_status else 'rejected'::public.order_status end,
      admin_note = nullif(trim(p_note), ''),
      reviewed_at = now()
  where id = p_order_id and status = 'pending'
  returning * into v_order;

  if not found then
    raise exception 'That payment has already been reviewed' using errcode = 'P0001';
  end if;

  if p_approve then
    insert into public.enrollments (course_id, student_id)
    values (v_order.course_id, v_order.student_id)
    on conflict do nothing;
  end if;
  return v_order;
end;
$$;
revoke execute on function public.review_order(uuid, boolean, text) from public, anon;
grant execute on function public.review_order(uuid, boolean, text) to authenticated;

-- Student withdraws their own pending order.
create or replace function public.cancel_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.orders set status = 'cancelled', reviewed_at = now()
  where id = p_order_id and status = 'pending' and student_id = auth.uid();
  if not found then
    raise exception 'That payment can''t be withdrawn' using errcode = 'P0001';
  end if;
end;
$$;
revoke execute on function public.cancel_order(uuid) from public, anon;
grant execute on function public.cancel_order(uuid) to authenticated;
