-- 002: growth — public counter, nomination tracking, daily admin stats, longer LinkedIn slugs
-- 1) Long (e.g. Arabic, percent-encoded) LinkedIn slugs
alter table public.cards drop constraint if exists cards_linkedin_url_check;
alter table public.cards add constraint cards_linkedin_url_check
  check (linkedin_url ~* '^https://([a-z]{2,3}\.)?linkedin\.com/in/[A-Za-z0-9_%.-]{2,}/?$' and length(linkedin_url) <= 340); -- Postgres caps {n,m} at 255

-- 2) Track nominations too
create or replace function public.track_event(p_name text, p_track text default '') returns void language plpgsql security definer set search_path = public as $$
begin
  if p_name not in ('card_created', 'download', 'linkedin_click', 'share_link', 'nominate') then return; end if;
  if coalesce(p_track, '') not in ('', 'talent', 'support', 'discover') then return; end if;
  perform public._rate('event', 3000, interval '1 hour');
  perform public._bump(p_name, p_track);
end $$;

-- 3) Public, aggregate-only counter (no personal data)
create or replace function public.public_stats() returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform public._rate('read', 6000, interval '1 hour');
  return jsonb_build_object(
    'created', (select coalesce(sum(n), 0) from public.events where name = 'card_created'),
    'published', (select count(*) from public.cards where status = 'published'));
end $$;

-- 4) Admin: daily series for the last 14 days
create or replace function public.admin_daily(p_key text) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public._admin_ok(p_key) then return jsonb_build_object('error', 'forbidden'); end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('day', d, 'e', e) order by d desc), '[]') from (
    select day d, jsonb_object_agg(name, n) e from (select day, name, sum(n) n from public.events where day > current_date - 14 group by 1, 2) s group by day) x);
end $$;

revoke execute on function public.public_stats(), public.admin_daily(text) from public;
grant execute on function public.public_stats(), public.admin_daily(text), public.track_event(text, text) to anon, authenticated;

-- 003 (applied): per-track counts for directory headers
create or replace function public.public_stats() returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform public._rate('read', 6000, interval '1 hour');
  return jsonb_build_object('created', (select coalesce(sum(n), 0) from public.events where name = 'card_created'),
    'published', (select count(*) from public.cards where status = 'published'),
    'talent', (select count(*) from public.cards where status = 'published' and track = 'talent'),
    'support', (select count(*) from public.cards where status = 'published' and track = 'support'));
end $$;
