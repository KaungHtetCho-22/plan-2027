-- One row per saved item (a goal, a calendar day, a journal page, a focus list).
create table public.docs (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  path text not null check (length(path) between 1 and 200),
  data jsonb not null check (octet_length(data::text) < 500000),
  updated_at timestamptz not null default clock_timestamp(),
  primary key (user_id, path)
);
create index docs_user_updated on public.docs (user_id, updated_at);

create function public.docs_touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end $$;
create trigger docs_touch before insert or update on public.docs
  for each row execute function public.docs_touch();

-- Row level security: a signed-in person reaches their own rows and nothing else.
alter table public.docs enable row level security;
revoke all on public.docs from anon, authenticated;
grant select, insert, update, delete on public.docs to authenticated;
create policy "read own" on public.docs for select to authenticated using ((select auth.uid()) = user_id);
create policy "add own" on public.docs for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "change own" on public.docs for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "delete own" on public.docs for delete to authenticated using ((select auth.uid()) = user_id);
