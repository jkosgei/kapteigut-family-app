# Kapteigut Family

A private web app for the Kapteigut family: a family tree that members build
together, and a student register where house registrars record every student
in high school, college, TVET or university.

This is **phase 1 (foundation)**: phone sign-in, join requests, admin approval
and roles, the database with its privacy rules, and the starting tree
(Generations 0 to 2 from the family lineage chart). The tree screens come in
phase 2 and the student register in phase 3.

## How access works

| Role | Who | Can do |
| --- | --- | --- |
| Admin | Johnson and the admins he names | Approve join requests, set roles and houses |
| Registrar | Designated Generation 3 members, one or more per house | Register students in their house (phase 3) |
| Member | Any approved family member | See and add to the tree |

- Sign-in is by phone number with a one-time SMS code.
- New people ask to join and say whose child they are; an admin approves them.
- The database itself enforces the rules (Postgres row-level security), so a
  member who is not approved sees no one in the tree, and only admins can
  change roles. Every change to people, relationships, houses and profiles is
  written to `change_log`.

## Set up

1. **Supabase project.** Create a project at supabase.com. In the SQL editor,
   run `supabase/migrations/20261214000000_phase1_foundation.sql`, then
   `supabase/seed.sql`.
2. **Phone sign-in.** In Supabase, open Authentication > Sign In / Providers >
   Phone, turn it on and connect an SMS provider that delivers to Kenyan
   numbers. Each code sent costs a little with the provider.
3. **Run locally.** Copy `.env.example` to `.env.local` and fill in the
   project URL and anon key from Project Settings > API. Then:

   ```bash
   npm install
   npm run dev
   ```

4. **Make the first admin.** Sign in with your phone and send a join request.
   Then, in the Supabase SQL editor:

   ```sql
   update profiles set role = 'admin', status = 'approved'
   where phone = '254712345678'; -- your number as Supabase stores it, without +
   ```

   From then on, admins approve everyone else in the app at `/admin`.

## Deploy on Vercel

Import the repository in Vercel, add `NEXT_PUBLIC_SUPABASE_URL` and
`NEXT_PUBLIC_SUPABASE_ANON_KEY` as environment variables, and deploy. The free
`*.vercel.app` address is fine to start.

## Code map

| Path | What it is |
| --- | --- |
| `supabase/migrations/` | Tables, triggers and row-level security |
| `supabase/seed.sql` | Starting tree: Generations 0 to 2 and the 11 houses |
| `src/proxy.ts` | Keeps the sign-in session fresh; sends signed-out visitors to `/sign-in` |
| `src/app/sign-in` | Phone number and SMS code |
| `src/app/request-access` | Join request form |
| `src/app/pending` | Waiting for approval |
| `src/app/home` | Member home |
| `src/app/admin` | Approvals and roles |
