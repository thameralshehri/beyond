-- Beyond — public layer (cards, directory, supporters, reports, admin). Run once in the Supabase SQL editor.
-- Access model: anon can NOT read or write tables directly. Everything goes through SECURITY DEFINER RPCs
-- that validate input, rate-limit per hashed client IP, and return only public fields.
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.cards (
  id uuid primary key default gen_random_uuid(),
  track text not null check (track in ('talent','support','discover')),
  clang text not null default 'ar' check (clang in ('ar','en','bi')),
  theme text not null default 'najd' check (theme in ('najd','ivory','night')),
  name text not null check (char_length(name) between 2 and 48),
  name_en text check (char_length(name_en) <= 48),
  title text check (char_length(title) <= 70),
  title_en text check (char_length(title_en) <= 70),
  field text check (char_length(field) <= 20),
  field_other text check (char_length(field_other) <= 40),
  stage text check (char_length(stage) <= 20),
  city text check (char_length(city) <= 10),
  skills text[] not null default '{}' check (cardinality(skills) <= 5),
  custom_skills text[] not null default '{}' check (cardinality(custom_skills) <= 5),
  archetype text check (char_length(archetype) <= 20),
  value_statement text check (char_length(value_statement) <= 200),
  achievement text check (char_length(achievement) <= 120),
  readiness text check (readiness in ('open','seeking','busy')),
  ways text[] not null default '{}' check (cardinality(ways) <= 4),
  interests text[] not null default '{}' check (cardinality(interests) <= 5),
  msg_idx int not null default 0 check (msg_idx between -1 and 10),
  msg_own text check (char_length(msg_own) <= 220),
  linkedin_url text check (linkedin_url ~* '^https://([a-z]{2,3}\.)?linkedin\.com/in/[A-Za-z0-9_%.-]{2,300}/?$'),
  search_text text not null default '' check (char_length(search_text) <= 2000),
  title_norm text not null default '' check (char_length(title_norm) <= 300),
  declared boolean not null default false,
  consent_at timestamptz not null,
  status text not null default 'published' check (status in ('published','hidden','removed')),
  token_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint talent_rules check (track <> 'talent' or (declared and linkedin_url is not null))
);
create index if not exists cards_list_idx on public.cards (track, status, created_at desc);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  card_id uuid references public.cards(id) on delete cascade,
  kind text not null check (kind in ('impersonation','offensive','misleading','deletion','other')),
  details text check (char_length(details) <= 1000),
  status text not null default 'open' check (status in ('open','actioned','dismissed')),
  created_at timestamptz not null default now()
);
create table if not exists public.rate_hits (bucket text not null, key text not null, at timestamptz not null default now());
create index if not exists rate_hits_idx on public.rate_hits (bucket, key, at);
create table if not exists public.events (day date not null default current_date, name text not null, track text not null default '', n int not null default 0, primary key (day, name, track));
create table if not exists public.settings (key text primary key, value jsonb not null);

alter table public.cards enable row level security;
alter table public.reports enable row level security;
alter table public.rate_hits enable row level security;
alter table public.events enable row level security;
alter table public.settings enable row level security;
revoke all on public.cards, public.reports, public.rate_hits, public.events, public.settings from anon, authenticated;

insert into public.settings values
  ('directory_enabled', 'true'), ('supporters_enabled', 'true'),
  ('admin_key_hash', to_jsonb('__ADMIN_HASH__'::text))
on conflict (key) do update set value = excluded.value;

-- ---------- helpers (not callable by clients) ----------
create or replace function public._client_key() returns text language sql stable set search_path = public, extensions as $$
  select encode(digest(coalesce(nullif(split_part(coalesce(current_setting('request.headers', true)::json->>'x-forwarded-for', ''), ',', 1), ''), 'na') || ':beyond', 'sha256'), 'hex')
$$;
create or replace function public._rate(p_bucket text, p_max int, p_window interval) returns void language plpgsql security definer set search_path = public, extensions as $$
declare k text := public._client_key(); c int;
  lim int := case p_bucket when 'publish' then 40 when 'manage' then 200 when 'read' then 6000 when 'report' then 30 when 'event' then 3000 else p_max end;
begin
  if random() < 0.02 then delete from public.rate_hits where at < now() - interval '1 day'; end if;
  select count(*) into c from public.rate_hits where bucket = p_bucket and key = k and at > now() - p_window;
  if c >= lim then raise exception 'rate_limited' using errcode = 'P0001'; end if;
  insert into public.rate_hits (bucket, key) values (p_bucket, k);
end $$;
create or replace function public._clean(t text, n int) returns text language sql immutable as $$
  select nullif(left(btrim(regexp_replace(regexp_replace(coalesce(t, ''), '[<>[:cntrl:]]', '', 'g'), '\s+', ' ', 'g')), n), '')
$$;
create or replace function public._arr(j jsonb, n int, len int) returns text[] language sql immutable as $$
  select coalesce(array(select public._clean(x, len) from jsonb_array_elements_text(case when jsonb_typeof(j) = 'array' then j else '[]'::jsonb end) x where public._clean(x, len) is not null limit n), '{}')
$$;
create or replace function public._bump(p_name text, p_track text) returns void language sql security definer set search_path = public as $$
  insert into public.events (day, name, track, n) values (current_date, p_name, coalesce(p_track, ''), 1)
  on conflict (day, name, track) do update set n = public.events.n + 1
$$;
create or replace function public._admin_ok(p_key text) returns boolean language plpgsql security definer set search_path = public, extensions as $$
begin
  perform public._rate('admin', 30, interval '1 hour');
  return encode(digest(coalesce(p_key, ''), 'sha256'), 'hex') = (select value #>> '{}' from public.settings where key = 'admin_key_hash');
end $$;
create or replace function public._pub(c public.cards) returns jsonb language sql stable as $$
  select jsonb_build_object('id', c.id, 'track', c.track, 'clang', c.clang, 'theme', c.theme, 'name', c.name, 'name_en', c.name_en,
    'title', c.title, 'title_en', c.title_en, 'field', c.field, 'field_other', c.field_other, 'stage', c.stage, 'city', c.city,
    'skills', to_jsonb(c.skills), 'custom_skills', to_jsonb(c.custom_skills), 'archetype', c.archetype, 'value', c.value_statement,
    'achievement', c.achievement, 'readiness', c.readiness, 'ways', to_jsonb(c.ways), 'interests', to_jsonb(c.interests),
    'msg_idx', c.msg_idx, 'msg_own', c.msg_own, 'linkedin', c.linkedin_url)
$$;
create or replace function public._apply(c public.cards, p jsonb) returns public.cards language plpgsql stable as $$
begin
  c.clang := coalesce(nullif(p->>'clang', ''), 'ar'); c.theme := coalesce(nullif(p->>'theme', ''), 'najd');
  c.name := public._clean(p->>'name', 48); c.name_en := public._clean(p->>'name_en', 48);
  c.title := public._clean(p->>'title', 70); c.title_en := public._clean(p->>'title_en', 70);
  c.field := public._clean(p->>'field', 20); c.field_other := public._clean(p->>'field_other', 40);
  c.stage := public._clean(p->>'stage', 20); c.city := public._clean(p->>'city', 10);
  c.skills := public._arr(p->'skills', 5, 12); c.custom_skills := public._arr(p->'custom_skills', 5, 30);
  c.archetype := public._clean(p->>'archetype', 20); c.value_statement := public._clean(p->>'value', 200);
  c.achievement := public._clean(p->>'achievement', 120); c.readiness := public._clean(p->>'readiness', 10);
  c.ways := public._arr(p->'ways', 4, 12); c.interests := public._arr(p->'interests', 5, 12);
  c.msg_idx := greatest(-1, least(10, coalesce((p->>'msg_idx')::int, 0))); c.msg_own := public._clean(p->>'msg_own', 220);
  c.linkedin_url := public._clean(p->>'linkedin', 400);
  c.search_text := coalesce(public._clean(lower(p->>'search_text'), 2000), ''); c.title_norm := coalesce(public._clean(lower(p->>'title_norm'), 300), '');
  c.declared := coalesce((p->>'declared')::boolean, false); c.updated_at := now();
  return c;
end $$;

-- ---------- public RPCs ----------
create or replace function public.get_settings() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('directory_enabled', (select value from public.settings where key = 'directory_enabled'),
                            'supporters_enabled', (select value from public.settings where key = 'supporters_enabled'))
$$;
create or replace function public.publish_card(p jsonb) returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare t text := encode(gen_random_bytes(24), 'hex'); c public.cards;
begin
  perform public._rate('publish', 5, interval '1 hour');
  if coalesce((p->>'consent')::boolean, false) is not true then raise exception 'consent_required' using errcode = 'P0001'; end if;
  c.track := p->>'track';
  c := public._apply(c, p);
  c.id := gen_random_uuid(); c.consent_at := now(); c.status := 'published'; c.token_hash := encode(digest(t, 'sha256'), 'hex'); c.created_at := now();
  insert into public.cards select (c).*;
  perform public._bump('published', c.track);
  return jsonb_build_object('id', c.id, 'token', t);
end $$;
create or replace function public.update_card(p_id uuid, p_token text, p jsonb) returns boolean language plpgsql security definer set search_path = public, extensions as $$
declare c public.cards;
begin
  perform public._rate('manage', 60, interval '1 hour');
  select * into c from public.cards where id = p_id and token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex') and status <> 'removed';
  if not found then raise exception 'not_found' using errcode = 'P0001'; end if;
  c := public._apply(c, p);
  update public.cards set (clang, theme, name, name_en, title, title_en, field, field_other, stage, city, skills, custom_skills, archetype, value_statement, achievement, readiness, ways, interests, msg_idx, msg_own, linkedin_url, search_text, title_norm, declared, updated_at)
    = (c.clang, c.theme, c.name, c.name_en, c.title, c.title_en, c.field, c.field_other, c.stage, c.city, c.skills, c.custom_skills, c.archetype, c.value_statement, c.achievement, c.readiness, c.ways, c.interests, c.msg_idx, c.msg_own, c.linkedin_url, c.search_text, c.title_norm, c.declared, now())
  where id = p_id;
  return true;
end $$;
create or replace function public.set_card_visibility(p_id uuid, p_token text, p_visible boolean) returns boolean language plpgsql security definer set search_path = public, extensions as $$
begin
  perform public._rate('manage', 60, interval '1 hour');
  update public.cards set status = case when p_visible then 'published' else 'hidden' end, updated_at = now()
  where id = p_id and token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex') and status <> 'removed';
  if not found then raise exception 'not_found' using errcode = 'P0001'; end if;
  return true;
end $$;
create or replace function public.delete_card(p_id uuid, p_token text) returns boolean language plpgsql security definer set search_path = public, extensions as $$
begin
  perform public._rate('manage', 60, interval '1 hour');
  delete from public.cards where id = p_id and token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex');
  if not found then raise exception 'not_found' using errcode = 'P0001'; end if;
  return true;
end $$;
create or replace function public.get_card(p_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare c public.cards;
begin
  perform public._rate('read', 600, interval '1 hour');
  select * into c from public.cards where id = p_id and status = 'published';
  if not found then return null; end if;
  return public._pub(c);
end $$;
create or replace function public.search_cards(p_track text, p_groups jsonb default '[]', p_field text default null, p_city text default null,
  p_stage text default null, p_ready text default null, p_skill text default null, p_offset int default 0) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare res jsonb; g jsonb := case when jsonb_typeof(p_groups) = 'array' then p_groups else '[]'::jsonb end;
begin
  perform public._rate('read', 600, interval '1 hour');
  if p_track not in ('talent', 'support') then raise exception 'not_listable' using errcode = 'P0001'; end if;
  if (select value from public.settings where key = case when p_track = 'talent' then 'directory_enabled' else 'supporters_enabled' end) <> 'true'::jsonb then
    raise exception 'disabled' using errcode = 'P0001'; end if;
  if jsonb_array_length(g) > 6 then g := (select jsonb_agg(e) from (select e from jsonb_array_elements(g) e limit 6) s); end if;
  select coalesce(jsonb_agg(public._pub(x.card) order by x.score desc, x.rot), '[]') into res from (
    select c as card,
      (select count(*) from jsonb_array_elements(g) grp where exists (select 1 from jsonb_array_elements_text(grp) s where length(s) > 0 and c.title_norm like '%' || s || '%')) as score,
      md5(c.id::text || current_date::text) as rot
    from public.cards c
    where c.track = p_track and c.status = 'published'
      and (p_field is null or c.field = p_field) and (p_city is null or c.city = p_city) and (p_stage is null or c.stage = p_stage)
      and (p_ready is null or c.readiness = p_ready) and (p_skill is null or p_skill = any (c.skills))
      and not exists (select 1 from jsonb_array_elements(g) grp where not exists (select 1 from jsonb_array_elements_text(grp) s where length(s) > 0 and c.search_text like '%' || s || '%'))
    order by score desc, rot limit 24 offset least(greatest(coalesce(p_offset, 0), 0), 240)
  ) x;
  return res;
end $$;
create or replace function public.report_card(p_card uuid, p_kind text, p_details text) returns boolean language plpgsql security definer set search_path = public as $$
begin
  perform public._rate('report', 10, interval '1 hour');
  insert into public.reports (card_id, kind, details) values (p_card, p_kind, public._clean(p_details, 1000));
  return true;
end $$;
create or replace function public.track_event(p_name text, p_track text default '') returns void language plpgsql security definer set search_path = public as $$
begin
  if p_name not in ('card_created', 'download', 'linkedin_click', 'share_link') then return; end if;
  if coalesce(p_track, '') not in ('', 'talent', 'support', 'discover') then return; end if;
  perform public._rate('event', 200, interval '1 hour');
  perform public._bump(p_name, p_track);
end $$;

-- ---------- admin RPCs (key-protected, brute-force limited) ----------
create or replace function public.admin_overview(p_key text) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public._admin_ok(p_key) then return jsonb_build_object('error', 'forbidden'); end if;
  return jsonb_build_object(
    'cards', (select coalesce(jsonb_object_agg(k, n), '{}') from (select track || ':' || status k, count(*) n from public.cards group by 1) s),
    'fields', (select coalesce(jsonb_object_agg(coalesce(field, '-'), n), '{}') from (select field, count(*) n from public.cards where track = 'talent' and status = 'published' group by 1) s),
    'events', (select coalesce(jsonb_object_agg(k, n), '{}') from (select name || ':' || track k, sum(n) n from public.events where day > current_date - 30 group by 1) s),
    'settings', public.get_settings(),
    'reports', (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'card', r.card_id, 'name', c.name, 'status_card', c.status, 'kind', r.kind, 'details', r.details, 'at', r.created_at) order by r.created_at desc), '[]')
                from public.reports r left join public.cards c on c.id = r.card_id where r.status = 'open'),
    'latest', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'track', track, 'name', name, 'title', title, 'status', status, 'at', created_at)), '[]')
               from (select * from public.cards order by created_at desc limit 50) s)
  );
end $$;
create or replace function public.admin_set_card(p_key text, p_id uuid, p_status text) returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not public._admin_ok(p_key) then return false; end if;
  update public.cards set status = p_status, updated_at = now() where id = p_id;
  return found;
end $$;
create or replace function public.admin_set_report(p_key text, p_id uuid, p_status text) returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not public._admin_ok(p_key) then return false; end if;
  update public.reports set status = p_status where id = p_id;
  return found;
end $$;
create or replace function public.admin_set_setting(p_key text, p_name text, p_value boolean) returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not public._admin_ok(p_key) then return false; end if;
  if p_name not in ('directory_enabled', 'supporters_enabled') then return false; end if;
  update public.settings set value = to_jsonb(p_value) where key = p_name;
  return found;
end $$;

-- ---------- permissions: clients may only call the public RPCs ----------
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.get_settings(), public.publish_card(jsonb), public.update_card(uuid, text, jsonb),
  public.set_card_visibility(uuid, text, boolean), public.delete_card(uuid, text), public.get_card(uuid),
  public.search_cards(text, jsonb, text, text, text, text, text, int), public.report_card(uuid, text, text), public.track_event(text, text),
  public.admin_overview(text), public.admin_set_card(text, uuid, text), public.admin_set_report(text, uuid, text), public.admin_set_setting(text, text, boolean)
to anon;
select 'beyond ready' as status;
