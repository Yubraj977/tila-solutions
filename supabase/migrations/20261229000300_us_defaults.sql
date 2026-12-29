-- Tila teaches from Syracuse, NY: Eastern time and US dollars.

alter table public.teacher_settings alter column timezone set default 'America/New_York';
update public.teacher_settings set timezone = 'America/New_York' where timezone = 'Asia/Kathmandu';

alter table public.courses alter column currency set default 'USD';
-- Existing courses were priced in rupees; move them to dollars (the e2e test course becomes $15).
update public.courses set currency = 'USD', price_cents = 1500
where currency <> 'USD' and price_cents is not null;
update public.courses set currency = 'USD' where currency <> 'USD';
