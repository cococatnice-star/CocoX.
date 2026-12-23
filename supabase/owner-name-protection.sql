-- Run this in Supabase SQL Editor once. This reserves CocoX [Owner] for
-- accounts registered by the verify-owner Edge Function.
create table if not exists public.cocox_owner_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  verified_at timestamptz not null default now()
);

alter table public.cocox_owner_accounts enable row level security;
revoke all on public.cocox_owner_accounts from anon, authenticated;

create or replace function public.prevent_owner_name_impersonation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if lower(trim(new.display_name)) = lower('CocoX [Owner]')
     and not exists (
       select 1 from public.cocox_owner_accounts oa
       where oa.user_id = auth.uid()
         and new.sender_id = auth.uid()
     ) then
    raise exception 'That display name is reserved for the verified owner.';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_cocox_owner_name on public.messages;
create trigger protect_cocox_owner_name
before insert or update of display_name, sender_id on public.messages
for each row execute function public.prevent_owner_name_impersonation();
