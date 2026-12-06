-- Beyond — public directory schema (NOT deployed; directory is behind CONFIG.features.directory = false).
-- Activate only after: legal classification (recruitment/intermediation licensing), PDPL review,
-- hosting/data-residency decision. No national ID, phone, DOB, salary, address, health data or CVs.
create extension if not exists pgcrypto;

create table public.cards (
  id uuid primary key default gen_random_uuid(),
  track text not null check (track in ('talent','support','discover')),
  owner_email_hash text not null,                 -- sha256(lower(email)); raw email kept only in auth.users, never public
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 48),
  title text check (char_length(title) <= 70),
  field text, stage text, city text,               -- ids from the app's fixed lists
  skills text[] default '{}' check (cardinality(skills) <= 5),
  value_statement text check (char_length(value_statement) <= 200),
  achievement text check (char_length(achievement) <= 120),
  readiness text check (readiness in ('open','seeking','busy') or readiness is null),
  show_city boolean not null default false,
  show_readiness boolean not null default false,
  linkedin_url text check (linkedin_url ~* '^https://([a-z]{2,3}\.)?linkedin\.com/in/[A-Za-z0-9\-_%.]{2,100}/?$'),
  message text check (char_length(message) <= 220),
  nationality_declared boolean not null default false,  -- self-declaration only; not verified
  public_consent_at timestamptz,                   -- separate explicit consent; null = not public
  status text not null default 'draft' check (status in ('draft','published','hidden','removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint talent_needs_linkedin check (track <> 'talent' or status <> 'published' or linkedin_url is not null),
  constraint talent_needs_declaration check (track <> 'talent' or nationality_declared)
);
create index on public.cards (track, status, field, city, stage);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  card_id uuid references public.cards(id) on delete set null,
  kind text not null check (kind in ('impersonation','offensive','misleading','deletion','other')),
  details text check (char_length(details) <= 1000),
  status text not null default 'open' check (status in ('open','actioned','dismissed')),
  created_at timestamptz not null default now()
);

create table public.admins (user_id uuid primary key references auth.users(id));

alter table public.cards enable row level security;
alter table public.reports enable row level security;
alter table public.admins enable row level security;

-- Public can read ONLY published + consented cards, through a view that hides owner columns.
create view public.public_cards with (security_invoker = true) as
  select id, track, name, title, field, stage,
         case when show_city then city end as city,
         skills, value_statement, achievement,
         case when show_readiness then readiness end as readiness,
         linkedin_url, message
  from public.cards where status = 'published' and public_consent_at is not null;
create policy "public read published" on public.cards for select using (status = 'published' and public_consent_at is not null);
-- Owners manage their own card (login via email magic link — no passwords).
create policy "owner read"   on public.cards for select using (auth.uid() = owner_id);
create policy "owner insert" on public.cards for insert with check (auth.uid() = owner_id);
create policy "owner update" on public.cards for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id and status <> 'removed');
create policy "owner delete" on public.cards for delete using (auth.uid() = owner_id);
-- Anyone may file a report; only admins read/act.
create policy "file report" on public.reports for insert with check (true);
create policy "admin reports" on public.reports for all using (exists (select 1 from public.admins a where a.user_id = auth.uid()));
create policy "admin cards"   on public.cards   for update using (exists (select 1 from public.admins a where a.user_id = auth.uid()));
-- Rate limiting & anti-scraping: enforce at the edge (Cloudflare WAF rate rules on /rest/*), paginate max 24 rows,
-- never expose a bulk export endpoint. Retention: hard-delete 'removed' cards after 30 days (scheduled job).
