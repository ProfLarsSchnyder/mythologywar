-- Run once in the Supabase SQL editor. Only the RPC exposes room data.
begin;
create schema if not exists mw_private;
revoke all on schema mw_private from public, anon, authenticated;
create table if not exists mw_private.rooms (
 id uuid primary key default gen_random_uuid(),
 host uuid not null unique, guest uuid unique,
 created timestamptz not null default now(),
 seen_host timestamptz not null default now(), seen_guest timestamptz,
 check (host <> guest)
);
alter table mw_private.rooms enable row level security;
create or replace function mw_private.prune() returns void language plpgsql
security definer set search_path='' as $$
begin
 delete from mw_private.rooms where seen_host < now()-interval '90 seconds'
 or (guest is not null and seen_guest < now()-interval '90 seconds')
 or (guest is null and created < now()-interval '10 minutes');
end $$;
create or replace function public.mw_room(op text, room uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare me uuid := auth.uid(); r mw_private.rooms;
begin
 if me is null then raise exception 'Sign in first'; end if;
 perform mw_private.prune();
 if op='list' then
  return coalesce((select jsonb_agg(jsonb_build_object('id',x.id) order by x.created desc)
    from (select id,created from mw_private.rooms where guest is null and host<>me
    order by created desc limit 50) x),'[]'::jsonb);
 elsif op in ('create','join') then
  perform pg_advisory_xact_lock(hashtextextended(me::text,0));
  if exists(select 1 from mw_private.rooms where me in (host,guest)) then raise exception 'already seated'; end if;
  if op='create' then insert into mw_private.rooms(host) values(me) returning * into r;
  else update mw_private.rooms set guest=me, seen_guest=now()
    where id=room and guest is null and host<>me returning * into r;
  end if;
 elsif op='pulse' then
  update mw_private.rooms set seen_host=case when host=me then now() else seen_host end,
    seen_guest=case when guest=me then now() else seen_guest end
    where id=room and me in (host,guest) returning * into r;
 elsif op='leave' then
  delete from mw_private.rooms where id=room and me in (host,guest);
  return 'true'::jsonb;
 else raise exception 'unknown operation'; end if;
 if r.id is null then return 'null'::jsonb; end if;
 return jsonb_build_object('id',r.id,'host',r.host=me,'paired',r.guest is not null);
end $$;
revoke all on function public.mw_room(text,uuid) from public,anon;
grant execute on function public.mw_room(text,uuid) to authenticated;
create or replace function public.mw_member(topic text) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from mw_private.rooms r where 'mw:'||r.id::text=topic and auth.uid() in(r.host,r.guest))
$$;
revoke all on function public.mw_member(text) from public,anon;
grant execute on function public.mw_member(text) to authenticated;
drop policy if exists mw_read on realtime.messages;
drop policy if exists mw_send on realtime.messages;
create policy mw_read on realtime.messages for select to authenticated
 using (extension='broadcast' and public.mw_member(realtime.topic()));
create policy mw_send on realtime.messages for insert to authenticated
 with check (extension='broadcast' and public.mw_member(realtime.topic()));
commit;
-- The RPC also cleans stale rooms when Cron is unavailable.
create extension if not exists pg_cron;
select cron.schedule('mythology-war-cleanup','* * * * *','select mw_private.prune()');
