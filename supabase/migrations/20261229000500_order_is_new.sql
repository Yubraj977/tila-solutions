-- complete_stripe_order now says whether this call recorded the payment, so the
-- receipt email goes out once even though the return page and the webhook both call it.

drop function public.complete_stripe_order(text, uuid, uuid, int, text);

create function public.complete_stripe_order(
  p_session_id text,
  p_student_id uuid,
  p_course_id uuid,
  p_amount_cents int,
  p_currency text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_new boolean;
begin
  insert into public.orders
    (student_id, course_id, amount_cents, currency, status, method, reference, stripe_session_id, reviewed_at)
  values
    (p_student_id, p_course_id, p_amount_cents, upper(p_currency), 'paid', 'stripe', p_session_id, p_session_id, now())
  on conflict (stripe_session_id) do nothing;
  v_new := found;

  insert into public.enrollments (course_id, student_id)
  values (p_course_id, p_student_id)
  on conflict do nothing;
  return v_new;
end;
$$;
revoke execute on function public.complete_stripe_order(text, uuid, uuid, int, text) from public, anon, authenticated;
grant execute on function public.complete_stripe_order(text, uuid, uuid, int, text) to service_role;
