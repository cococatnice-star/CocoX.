-- Coconut Water group chats. Run once in Supabase SQL Editor.
create table if not exists public.chat_groups (
 id uuid primary key default gen_random_uuid(),
 name text not null check (char_length(name) between 1 and 48),
 owner_id uuid not null references public.profiles(id) on delete cascade,
 created_at timestamptz not null default now()
);
create table if not exists public.chat_group_members (
 group_id uuid not null references public.chat_groups(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 joined_at timestamptz not null default now(),
 primary key (group_id,user_id)
);
create table if not exists public.chat_group_messages (
 id bigint generated always as identity primary key,
 group_id uuid not null references public.chat_groups(id) on delete cascade,
 sender_id uuid not null references public.profiles(id) on delete cascade,
 content text not null check (char_length(content) between 1 and 500),
 created_at timestamptz not null default now()
);
create index if not exists chat_group_messages_group_time on public.chat_group_messages(group_id,created_at);
create or replace function public.is_cocox_group_member(target_group uuid)
returns boolean language sql security definer stable set search_path = public
as $$ select exists(select 1 from public.chat_group_members where group_id=target_group and user_id=auth.uid()) $$;
grant execute on function public.is_cocox_group_member(uuid) to authenticated;
alter table public.chat_groups enable row level security;
alter table public.chat_group_members enable row level security;
alter table public.chat_group_messages enable row level security;
drop policy if exists "Members can view their groups" on public.chat_groups;
create policy "Members can view their groups" on public.chat_groups for select to authenticated using (public.is_cocox_group_member(id));
drop policy if exists "Signed in users create groups" on public.chat_groups;
create policy "Signed in users create groups" on public.chat_groups for insert to authenticated with check (owner_id=auth.uid());
drop policy if exists "Members view group roster" on public.chat_group_members;
create policy "Members view group roster" on public.chat_group_members for select to authenticated using (public.is_cocox_group_member(chat_group_members.group_id));
drop policy if exists "Creator adds first member" on public.chat_group_members;
create policy "Creator adds first member" on public.chat_group_members for insert to authenticated with check (user_id=auth.uid() and exists(select 1 from public.chat_groups g where g.id=group_id and g.owner_id=auth.uid()));
drop policy if exists "Group members add accepted friends" on public.chat_group_members;
create policy "Group members add accepted friends" on public.chat_group_members for insert to authenticated with check (
 public.is_cocox_group_member(chat_group_members.group_id)
 and exists(select 1 from public.friendships f where f.status='accepted' and ((f.requester_id=auth.uid() and f.addressee_id=user_id) or (f.addressee_id=auth.uid() and f.requester_id=user_id)))
);
drop policy if exists "Members can leave groups" on public.chat_group_members;
create policy "Members can leave groups" on public.chat_group_members for delete to authenticated using (user_id=auth.uid());
drop policy if exists "Members read group messages" on public.chat_group_messages;
create policy "Members read group messages" on public.chat_group_messages for select to authenticated using (public.is_cocox_group_member(chat_group_messages.group_id));
drop policy if exists "Members send group messages" on public.chat_group_messages;
create policy "Members send group messages" on public.chat_group_messages for insert to authenticated with check (sender_id=auth.uid() and public.is_cocox_group_member(chat_group_messages.group_id));
do $$ begin alter publication supabase_realtime add table public.chat_group_messages; exception when duplicate_object then null; end $$;
