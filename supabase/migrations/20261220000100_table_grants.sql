-- This project does not auto-grant table privileges to API roles, so grant them
-- explicitly. RLS policies still decide which rows each user can touch.
grant usage on schema public to authenticated;

grant select on public.profiles to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;

grant select, update on public.teacher_settings to authenticated;
grant select, insert, update, delete on public.availability_rules to authenticated;
grant select, insert, update, delete on public.blocked_days to authenticated;
grant select, update on public.bookings to authenticated;
