-- A daily cap on AI requests, so a mistake can never run up a large bill.
create table public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  n integer not null default 0,
  primary key (user_id, day)
);
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated;

-- Counts one request for the signed-in person. Returns how many are left today, or -1 when none are.
create function public.ai_take() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  cap constant integer := 40;
  used integer;
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;
  insert into public.ai_usage as u (user_id, day, n)
  values (auth.uid(), (now() at time zone 'Asia/Bangkok')::date, 1)
  on conflict (user_id, day) do update set n = u.n + 1 where u.n < cap
  returning u.n into used;
  return case when used is null then -1 else cap - used end;
end $$;
revoke execute on function public.ai_take() from public, anon;
grant execute on function public.ai_take() to authenticated;
