-- Server-only jobs (purchase emails, class reminders) use the secret key, i.e. service_role.
-- This project grants nothing by default, so give it only what those jobs read and write.

grant usage on schema public to service_role;
grant select on public.courses, public.profiles, public.teacher_settings to service_role;
grant select, update (reminded_at) on public.bookings to service_role;
