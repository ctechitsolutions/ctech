-- CS-Tech website schema. Run in the Supabase SQL editor. Safe to run twice.
-- Security model: RLS on with NO policies, and anon/authenticated revoked.
-- Only the backend (secret key, service_role) can touch these tables.

create table if not exists site_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  summary text not null default '',
  description text not null default '',
  icon text not null default 'briefcase',
  image_url text not null default '',
  highlights jsonb not null default '[]',
  price numeric(8,2) check (price >= 0),
  compare_at_price numeric(8,2),
  price_unit text not null default '',
  published boolean not null default true,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (compare_at_price is null or compare_at_price > price)
);

create table if not exists plans (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  months int,
  assistants int,
  features jsonb not null default '[]',
  featured boolean not null default false,
  price numeric(8,2) not null check (price >= 0),
  compare_at_price numeric(8,2),
  price_unit text not null default '',
  published boolean not null default true,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (compare_at_price is null or compare_at_price > price)
);

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  image_url text not null default '',
  price numeric(8,2) not null check (price >= 0),
  compare_at_price numeric(8,2),
  price_unit text not null default '',
  published boolean not null default true,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (compare_at_price is null or compare_at_price > price)
);

create table if not exists faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  published boolean not null default true,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists company_values (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null default '',
  image_url text not null default '',
  published boolean not null default true,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists team_members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text not null default '',
  bio text not null default '',
  photo_url text not null default '',
  linkedin_url text not null default '',
  published boolean not null default true,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists steps (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null default '',
  published boolean not null default true,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists interview_questions (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  tip text not null,
  published boolean not null default true,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text not null,
  interest text not null default '',
  message text not null,
  status text not null default 'New' check (status in ('New', 'Contacted', 'Closed')),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists enquiries_status_created on enquiries (status, created_at desc);

do $$
declare t text;
begin
  foreach t in array array['site_settings','services','plans','products','faqs',
                           'company_values','team_members','steps','interview_questions','enquiries'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;

-- Images uploaded from the admin panel. Public to read; only the backend can write.
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;
