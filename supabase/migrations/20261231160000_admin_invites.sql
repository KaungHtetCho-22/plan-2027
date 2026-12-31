-- The person who runs the site can create and switch off invite codes from the page.
-- Add an admin by hand: insert into private.admins (user_id) select id from auth.users where email = '...';
create table private.admins (user_id uuid primary key references auth.users (id) on delete cascade);
alter table private.invites add column note text not null default '' check (length(note) <= 60), add column created_at timestamptz not null default now();

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.admins where user_id = auth.uid())
$$;

create function public.invite_list() returns table (code text, note text, max_uses integer, uses integer, active boolean, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'admins only' using errcode = '42501'; end if;
  return query select i.code, i.note, i.max_uses, i.uses, i.active, i.created_at from private.invites i order by i.created_at desc;
end $$;

create function public.invite_make(p_note text, p_uses integer) returns text
language plpgsql security definer set search_path = '' as $$
declare c text := 'plan-' || left(replace(gen_random_uuid()::text, '-', ''), 12);
begin
  if not public.is_admin() then raise exception 'admins only' using errcode = '42501'; end if;
  if p_uses is null or p_uses not between 1 and 100 then raise exception 'uses must be 1 to 100' using errcode = '22023'; end if;
  insert into private.invites (code, note, max_uses) values (c, left(trim(coalesce(p_note, '')), 60), p_uses);
  return c;
end $$;

create function public.invite_set(p_code text, p_active boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'admins only' using errcode = '42501'; end if;
  update private.invites set active = p_active where code = p_code;
end $$;

revoke execute on function public.is_admin(), public.invite_list(), public.invite_make(text, integer), public.invite_set(text, boolean) from public, anon;
grant execute on function public.is_admin(), public.invite_list(), public.invite_make(text, integer), public.invite_set(text, boolean) to authenticated;
