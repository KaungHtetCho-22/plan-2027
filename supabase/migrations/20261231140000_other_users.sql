-- Lets other people register, with an invite code. Codes are added by hand and never committed here:
--   insert into private.invites (code, max_uses) values ('something-long', 20);
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table private.invites (
  code text primary key check (length(code) >= 10),
  max_uses integer not null default 20,
  uses integer not null default 0,
  active boolean not null default true
);

create function private.need_invite() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update private.invites set uses = uses + 1
    where code = lower(trim(new.raw_user_meta_data ->> 'invite')) and active and uses < max_uses;
  if not found then
    raise exception 'invite code not valid' using errcode = '42501';
  end if;
  new.raw_user_meta_data := new.raw_user_meta_data - 'invite';
  return new;
end $$;
revoke execute on function private.need_invite() from public, anon, authenticated;
create trigger need_invite before insert on auth.users for each row execute function private.need_invite();

-- AI runs on the site owner's key, so only listed people can use it.
create table public.ai_access (
  user_id uuid primary key references auth.users (id) on delete cascade,
  cap integer not null default 10 check (cap between 0 and 200)
);
alter table public.ai_access enable row level security;
revoke all on public.ai_access from anon, authenticated;
grant select on public.ai_access to authenticated;
create policy "see own" on public.ai_access for select to authenticated using ((select auth.uid()) = user_id);

create or replace function public.ai_take() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  most integer;
  used integer;
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;
  select a.cap into most from public.ai_access a where a.user_id = auth.uid();
  if coalesce(most, 0) < 1 then return -1; end if;
  insert into public.ai_usage as u (user_id, day, n)
  values (auth.uid(), (now() at time zone 'Asia/Bangkok')::date, 1)
  on conflict (user_id, day) do update set n = u.n + 1 where u.n < most
  returning u.n into used;
  return case when used is null then -1 else most - used end;
end $$;

-- Shared free storage: at most 300 images each.
create function public.paper_images() returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::integer from storage.objects
  where bucket_id = 'papers' and (storage.foldername(name))[1] = auth.uid()::text
$$;
revoke execute on function public.paper_images() from public, anon;
grant execute on function public.paper_images() to authenticated;
drop policy "papers add own" on storage.objects;
create policy "papers add own" on storage.objects for insert to authenticated
  with check (bucket_id = 'papers' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.paper_images()) < 300);

-- Anyone can delete their own account. Everything they saved goes with it.
create function public.delete_me() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke execute on function public.delete_me() from public, anon;
grant execute on function public.delete_me() to authenticated;
