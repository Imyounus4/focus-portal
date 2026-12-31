-- First, last and preferred names. Each person sets them once, and no two
-- people can have the same preferred name.
-- Run in the Supabase SQL Editor after 20261231050000_profile_page.sql.
-- Safe to run more than once.

begin;

-- First and last names are private, so they are kept apart from profiles, which
-- roommates can read. The preferred name is copied to profiles.display_name.
-- preferred_key is what must be unique: it ignores capitals and characters that
-- can't be seen, so "Sam" and "sam" count as the same name.
create table if not exists public.member_names (
  user_id uuid primary key references auth.users (id) on delete cascade,
  first_name text not null check (char_length(first_name) between 1 and 50),
  last_name text not null check (char_length(last_name) between 1 and 50),
  preferred_name text not null
    check (char_length(preferred_name) between 1 and 40),
  preferred_key text not null unique
    generated always as (
      lower(regexp_replace(
        preferred_name,
        '[\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]', '', 'g'
      ))
    ) stored
    check (preferred_key <> ''),
  created_at timestamptz not null default now()
);

alter table public.member_names enable row level security;
revoke all on public.member_names from anon, authenticated;
-- Read-only: names are set once, through the function below.
grant select on public.member_names to authenticated;

drop policy if exists "Users read their own names" on public.member_names;
create policy "Users read their own names" on public.member_names
  for select to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.tidy_name(name text)
returns text
language sql
immutable
set search_path = ''
as $$
  select btrim(regexp_replace(normalize(name, NFKC), '\s+', ' ', 'g'));
$$;

-- Returns 'saved', 'taken' if someone else has the preferred name, or
-- 'already_set' if this person's names were saved before.
create or replace function public.set_my_names(
  first_name text,
  last_name text,
  preferred_name text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  chosen text := public.tidy_name(preferred_name);
begin
  if me is null then
    raise exception 'Not signed in';
  end if;

  insert into public.member_names (user_id, first_name, last_name, preferred_name)
  values (me, public.tidy_name(first_name), public.tidy_name(last_name), chosen)
  on conflict do nothing;

  if not found then
    if exists (select 1 from public.member_names n where n.user_id = me) then
      return 'already_set';
    end if;
    return 'taken';
  end if;

  insert into public.profiles (id, display_name)
  values (me, chosen)
  on conflict (id) do update set display_name = excluded.display_name;
  return 'saved';
end;
$$;

revoke execute on function
  public.tidy_name(text),
  public.set_my_names(text, text, text)
from public, anon, authenticated;
grant execute on function public.set_my_names(text, text, text) to authenticated;

-- Only set_my_names can write a display name now, so nobody can take on
-- someone else's. New profiles have no name until then.
alter table public.profiles alter column display_name drop not null;
revoke insert, update on public.profiles from anon, authenticated;
grant insert (id) on public.profiles to authenticated;

commit;
