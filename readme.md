# Tila Solutions

Online classes platform for Tila: live class booking, courses & materials, and payments.
Built with Next.js 16 + Supabase.

## Setup

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in your Supabase URL and publishable key.
3. Run the SQL in `supabase/migrations/` (Supabase SQL editor, or `supabase db push`).
4. `npm run dev` and open http://localhost:3000
5. Sign up with Tila's email, then make that account the admin:

   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'tila@example.com');
   ```
