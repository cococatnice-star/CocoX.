-- Shared public list of the names visitors enter in "Who gave you the website?".
-- Run this once in the Supabase SQL Editor for the project used by Coconut Water OS.
create table if not exists public.website_referral_credits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 60),
  created_at timestamptz not null default now()
);

alter table public.website_referral_credits enable row level security;

grant select on public.website_referral_credits to anon, authenticated;
grant insert (user_id, name) on public.website_referral_credits to authenticated;
grant update (name) on public.website_referral_credits to authenticated;

 drop policy if exists "Anyone can read website credits" on public.website_referral_credits;
create policy "Anyone can read website credits"
  on public.website_referral_credits for select
  to anon, authenticated
  using (true);

drop policy if exists "Visitors can add their own website credit" on public.website_referral_credits;
create policy "Visitors can add their own website credit"
  on public.website_referral_credits for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Visitors can update their own website credit" on public.website_referral_credits;
create policy "Visitors can update their own website credit"
  on public.website_referral_credits for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
