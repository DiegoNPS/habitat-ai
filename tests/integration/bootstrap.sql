-- Executed only after the harness verifies the owned localhost cluster.
do $$ begin
 if not exists(select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
 if not exists(select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
end $$;
create schema if not exists auth;
create table if not exists auth.users(id uuid primary key);
create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
grant usage on schema public,auth to anon,authenticated;
grant execute on function auth.uid() to anon,authenticated;
create schema if not exists storage;
create table if not exists storage.buckets(id text primary key,name text not null,public boolean not null default false);
create table if not exists storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text references storage.buckets,name text not null);
alter table storage.objects enable row level security;
grant usage on schema storage to anon,authenticated;
grant select,insert,update,delete on storage.objects to anon,authenticated;
