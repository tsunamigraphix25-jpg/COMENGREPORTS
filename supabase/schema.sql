-- Project Pulse shared database schema (Supabase / PostgreSQL)
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  project text not null check (project in ('Huawei','Nokia')),
  role text not null default 'coordinator' check (role in ('coordinator','manager','admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.assets (
  id text primary key,
  project text not null check (project in ('Huawei','Nokia')),
  name text not null,
  province text not null default '',
  location text not null default '',
  status text not null default 'Not Started' check (status in ('Completed','WIP','On Hold','Not Started')),
  progress numeric(5,2) not null default 0 check (progress between 0 and 100),
  team text not null default '',
  detail text not null default '',
  source_updated_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.weekly_updates (
  id uuid primary key default gen_random_uuid(),
  asset_id text not null references public.assets(id),
  project text not null check (project in ('Huawei','Nokia')),
  reporting_week date not null,
  status text not null check (status in ('Completed','WIP','On Hold','Not Started')),
  progress numeric(5,2) not null check (progress between 0 and 100),
  team text not null default '',
  coordinator_id uuid not null references auth.users(id),
  notes text not null default '',
  created_at timestamptz not null default now(),
  unique(asset_id, reporting_week)
);

create table if not exists public.challenges (
  id uuid primary key default gen_random_uuid(),
  project text not null check (project in ('Huawei','Nokia')),
  asset_id text references public.assets(id),
  reporting_week date not null,
  category text not null,
  description text not null,
  action_required text not null default '',
  raised_by uuid not null references auth.users(id),
  status text not null default 'Open' check (status in ('Open','In Progress','Resolved')),
  created_at timestamptz not null default now()
);

create index if not exists weekly_updates_week_idx on public.weekly_updates(reporting_week);
create index if not exists challenges_week_idx on public.challenges(reporting_week);
create index if not exists assets_project_idx on public.assets(project);

alter table public.profiles enable row level security;
alter table public.assets enable row level security;
alter table public.weekly_updates enable row level security;
alter table public.challenges enable row level security;

drop policy if exists "Authenticated users can read profiles" on public.profiles;
create policy "Authenticated users can read profiles" on public.profiles for select to authenticated using (true);
drop policy if exists "Users can create their own profile" on public.profiles;
create policy "Users can create their own profile" on public.profiles for insert to authenticated with check (auth.uid() = id);
drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "Authenticated users can read assets" on public.assets;
create policy "Authenticated users can read assets" on public.assets for select to authenticated using (true);
drop policy if exists "Admins can manage assets" on public.assets;
create policy "Admins can manage assets" on public.assets for all to authenticated using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin')) with check (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'));

drop policy if exists "Authenticated users can read weekly updates" on public.weekly_updates;
create policy "Authenticated users can read weekly updates" on public.weekly_updates for select to authenticated using (true);
drop policy if exists "Coordinators can submit own project updates" on public.weekly_updates;
create policy "Coordinators can submit own project updates" on public.weekly_updates for insert to authenticated with check (
  coordinator_id = auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and (p.project=project or p.role in ('manager','admin')))
);
drop policy if exists "Authors and admins can update weekly updates" on public.weekly_updates;
create policy "Authors and admins can update weekly updates" on public.weekly_updates for update to authenticated using (
  coordinator_id=auth.uid() or exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin')
) with check (
  coordinator_id=auth.uid() or exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin')
);

drop policy if exists "Authenticated users can read challenges" on public.challenges;
create policy "Authenticated users can read challenges" on public.challenges for select to authenticated using (true);
drop policy if exists "Coordinators can log project challenges" on public.challenges;
create policy "Coordinators can log project challenges" on public.challenges for insert to authenticated with check (
  raised_by=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid() and (p.project=project or p.role in ('manager','admin')))
);
drop policy if exists "Authors and admins can update challenges" on public.challenges;
create policy "Authors and admins can update challenges" on public.challenges for update to authenticated using (
  raised_by=auth.uid() or exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin')
) with check (
  raised_by=auth.uid() or exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin')
);

-- Register the two coordinator profiles after creating their Supabase Auth users.
-- Set Samuel's project to Huawei and Jason's project to Nokia.
