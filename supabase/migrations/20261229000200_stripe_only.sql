-- Payments are Stripe only (US account). Manual bank/eSewa payments are retired;
-- Nepal payment methods may come back later, so the tables and columns stay.

alter table public.courses alter column currency set default 'USD';

-- Students can no longer file a manual payment or withdraw one.
revoke execute on function public.submit_course_payment(uuid, text) from authenticated;
revoke execute on function public.cancel_order(uuid) from authenticated;
revoke execute on function public.review_order(uuid, boolean, text) from authenticated;

-- Nothing is left to review a pending manual payment, so close any that remain.
update public.orders
set status = 'cancelled', reviewed_at = now(), admin_note = 'Manual payments were retired; pay by card instead.'
where status = 'pending' and method = 'manual';
