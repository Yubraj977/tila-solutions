-- Class reminders: a daily job emails students about classes in the next 24 hours.
-- reminded_at makes sure each class is reminded once.

alter table public.bookings add column reminded_at timestamptz;

create index bookings_unreminded_idx on public.bookings (starts_at)
  where status = 'confirmed' and reminded_at is null;
