-- Stripe Checkout: a card payment that Stripe confirms enrolls the student straight away.
-- Runs beside the manual flow; both record their payment in public.orders.

alter table public.orders
  add column stripe_session_id text unique;

-- Called by the server (service role) after it has confirmed the session with Stripe.
-- Safe to call twice for the same session: the success page and the webhook both do.
create or replace function public.complete_stripe_order(
  p_session_id text,
  p_student_id uuid,
  p_course_id uuid,
  p_amount_cents int,
  p_currency text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.orders
    (student_id, course_id, amount_cents, currency, status, method, reference, stripe_session_id, reviewed_at)
  values
    (p_student_id, p_course_id, p_amount_cents, upper(p_currency), 'paid', 'stripe', p_session_id, p_session_id, now())
  on conflict (stripe_session_id) do nothing;

  insert into public.enrollments (course_id, student_id)
  values (p_course_id, p_student_id)
  on conflict do nothing;
end;
$$;
revoke execute on function public.complete_stripe_order(text, uuid, uuid, int, text) from public, anon, authenticated;
grant execute on function public.complete_stripe_order(text, uuid, uuid, int, text) to service_role;
