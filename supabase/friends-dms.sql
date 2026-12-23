-- Run this once in Supabase SQL Editor (after chat-reports.sql).
-- Adds profiles with friend codes and pictures, friend requests, and private messages between accepted friends.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null default 'CocoX user' check (char_length(username) between 1 and 24),
  friend_code text not null unique default upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8)),
  avatar_url text check (avatar_url is null or char_length(avatar_url) < 200000),
  status_text text not null default '' check (char_length(status_text) <= 60),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "Profiles readable by signed-in users" on public.profiles;
create policy "Profiles readable by signed-in users" on public.profiles for select to authenticated using (true);
drop policy if exists "Users create own profile" on public.profiles;
create policy "Users create own profile" on public.profiles for insert to authenticated with check (id = auth.uid());
drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
-- Friend codes can't be changed by users.
revoke update (friend_code) on public.profiles from authenticated;

create table if not exists public.friendships (
  id bigint generated always as identity primary key,
  requester_id uuid not null references public.profiles(id) on delete cascade,
  addressee_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  check (requester_id <> addressee_id)
);
create unique index if not exists friendships_pair on public.friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
alter table public.friendships enable row level security;
drop policy if exists "See own friendships" on public.friendships;
create policy "See own friendships" on public.friendships for select to authenticated using (auth.uid() in (requester_id, addressee_id));
drop policy if exists "Send friend requests" on public.friendships;
create policy "Send friend requests" on public.friendships for insert to authenticated with check (requester_id = auth.uid() and status = 'pending');
drop policy if exists "Accept incoming requests" on public.friendships;
create policy "Accept incoming requests" on public.friendships for update to authenticated using (addressee_id = auth.uid()) with check (addressee_id = auth.uid() and status = 'accepted');
drop policy if exists "Remove own friendships" on public.friendships;
create policy "Remove own friendships" on public.friendships for delete to authenticated using (auth.uid() in (requester_id, addressee_id));

create table if not exists public.direct_messages (
  id bigint generated always as identity primary key,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists direct_messages_pair on public.direct_messages (sender_id, recipient_id, created_at);
alter table public.direct_messages enable row level security;
drop policy if exists "Read own DMs" on public.direct_messages;
create policy "Read own DMs" on public.direct_messages for select to authenticated using (auth.uid() in (sender_id, recipient_id));
drop policy if exists "DM accepted friends only" on public.direct_messages;
create policy "DM accepted friends only" on public.direct_messages for insert to authenticated with check (
  sender_id = auth.uid() and exists (
    select 1 from public.friendships f
    where f.status = 'accepted'
      and ((f.requester_id = sender_id and f.addressee_id = recipient_id) or (f.requester_id = recipient_id and f.addressee_id = sender_id))
  )
);

do $$ begin
  begin alter publication supabase_realtime add table public.direct_messages; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.friendships; exception when duplicate_object then null; end;
end $$;
