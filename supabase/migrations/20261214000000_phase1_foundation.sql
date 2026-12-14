-- Phase 1: people, relationships, houses, user profiles, change log, and
-- row-level security. Students arrive in phase 3.

create extension if not exists pgcrypto;

-- Types ----------------------------------------------------------------------

create type app_role as enum ('admin', 'registrar', 'member');
create type access_status as enum ('pending', 'approved', 'rejected');
create type relationship_kind as enum ('parent_of', 'spouse_of');
create type house_kind as enum ('son', 'daughter');

-- People and the tree --------------------------------------------------------

create table people (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  second_name text,
  other_names text,
  known_as text,
  gender text check (gender in ('male', 'female')),
  birth_year int check (birth_year between 1800 and 2200),
  death_year int check (death_year between 1800 and 2200),
  is_living boolean not null default true,
  -- A stand-in for an unknown person, such as Kipkirei's unnamed parent.
  is_placeholder boolean not null default false,
  -- Counted from Kipkirei Arap Teigut = 0.
  generation int,
  house_id uuid,
  married_in_from text,
  home_area text,
  notes text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table houses (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  kind house_kind not null,
  head_person_id uuid not null references people (id) on delete restrict,
  created_at timestamptz not null default now()
);

alter table people
  add constraint people_house_fk foreign key (house_id) references houses (id) on delete set null;

create table relationships (
  id uuid primary key default gen_random_uuid(),
  person_a uuid not null references people (id) on delete cascade,
  person_b uuid not null references people (id) on delete cascade,
  -- parent_of: person_a is a parent of person_b.
  -- spouse_of: person_a and person_b are married; spouse_order counts wives.
  kind relationship_kind not null,
  spouse_order int,
  start_year int,
  end_year int,
  confirmed boolean not null default true,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint relationships_not_self check (person_a <> person_b),
  constraint relationships_unique unique (person_a, person_b, kind)
);

create index relationships_person_a_idx on relationships (person_a);
create index relationships_person_b_idx on relationships (person_b);
create index people_house_idx on people (house_id);

-- Logins ---------------------------------------------------------------------

create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  phone text not null,
  full_name text not null,
  role app_role not null default 'member',
  status access_status not null default 'pending',
  -- What the person wrote when asking to join, e.g. whose child they are.
  join_note text,
  -- The house the person says they belong to; an admin confirms it.
  requested_house_id uuid references houses (id) on delete set null,
  person_id uuid references people (id) on delete set null,
  -- For registrars: the house whose students they may register.
  house_id uuid references houses (id) on delete set null,
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

-- Audit trail ----------------------------------------------------------------

create table change_log (
  id bigint generated always as identity primary key,
  actor uuid,
  table_name text not null,
  row_id text,
  action text not null,
  before jsonb,
  after jsonb,
  at timestamptz not null default now()
);

-- Helpers --------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from profiles
    where id = auth.uid() and role = 'admin' and status = 'approved'
  );
$$;

create or replace function public.is_approved_member()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from profiles where id = auth.uid() and status = 'approved'
  );
$$;

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger people_touch before update on people
  for each row execute function touch_updated_at();

create or replace function public.write_change_log()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into change_log (actor, table_name, row_id, action, before, after)
  values (
    auth.uid(),
    tg_table_name,
    coalesce((case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end) ->> 'id', null),
    lower(tg_op),
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end
  );
  return coalesce(new, old);
end;
$$;

create trigger people_log after insert or update or delete on people
  for each row execute function write_change_log();
create trigger relationships_log after insert or update or delete on relationships
  for each row execute function write_change_log();
create trigger houses_log after insert or update or delete on houses
  for each row execute function write_change_log();
create trigger profiles_log after insert or update or delete on profiles
  for each row execute function write_change_log();

-- Only admins may change role, status, house or review fields. A new profile
-- always starts as a pending member, whatever the app sends.
create or replace function public.guard_profile_changes()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- No signed-in user means the SQL editor or the service role (used once to
  -- make the first admin); row-level security already blocks anonymous users.
  if auth.uid() is null then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if not public.is_admin() then
      new.role := 'member';
      new.status := 'pending';
      new.house_id := null;
      new.person_id := null;
      new.reviewed_by := null;
      new.reviewed_at := null;
    end if;
    return new;
  end if;

  if not public.is_admin() then
    if new.role is distinct from old.role
      or new.status is distinct from old.status
      or new.house_id is distinct from old.house_id
      or new.person_id is distinct from old.person_id
      or new.reviewed_by is distinct from old.reviewed_by
      or new.reviewed_at is distinct from old.reviewed_at then
      raise exception 'Only an admin can change role, access, house or linked person';
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_guard before insert or update on profiles
  for each row execute function guard_profile_changes();

-- Row-level security ---------------------------------------------------------

alter table people enable row level security;
alter table houses enable row level security;
alter table relationships enable row level security;
alter table profiles enable row level security;
alter table change_log enable row level security;

-- The tree is visible only to approved members.
create policy people_read on people for select using (is_approved_member());
create policy people_insert on people for insert with check (is_approved_member());
create policy people_update on people for update using (is_approved_member()) with check (is_approved_member());
create policy people_delete on people for delete using (is_admin());

create policy relationships_read on relationships for select using (is_approved_member());
create policy relationships_insert on relationships for insert with check (is_approved_member());
create policy relationships_update on relationships for update using (is_approved_member()) with check (is_approved_member());
create policy relationships_delete on relationships for delete using (is_admin());

-- Anyone signed in can see house names, so the join form can offer them.
create policy houses_read on houses for select using (auth.uid() is not null);
create policy houses_write on houses for all using (is_admin()) with check (is_admin());

-- People see their own profile; admins see and manage everyone's.
create policy profiles_read_own on profiles for select using (id = auth.uid() or is_admin());
create policy profiles_insert_own on profiles for insert with check (id = auth.uid());
create policy profiles_update_own on profiles for update using (id = auth.uid() or is_admin()) with check (id = auth.uid() or is_admin());
create policy profiles_delete on profiles for delete using (is_admin());

create policy change_log_read on change_log for select using (is_admin());
-- No insert/update/delete policies: only the security-definer trigger writes.
