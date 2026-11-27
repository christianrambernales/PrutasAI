-- 0008_monitoring_and_preferences_sync.sql
-- Adds:
-- 1. updated_at on conversation_message (expected by restoreConversations).
-- 2. monitoring_session & monitoring_checkpoint tables for multi-device sync
--    (photos remain on-device; only metadata, labels, observations, and notes sync).
-- 3. user_preference table for cross-device account preferences.

-- ============================================================================
-- 1. conversation_message.updated_at
-- ============================================================================

alter table public.conversation_message add column if not exists updated_at timestamptz default now();
update public.conversation_message set updated_at = created_at where updated_at is null;
alter table public.conversation_message alter column updated_at set not null;

create or replace function public.upsert_conversation_message_atomic(
  p_id uuid,
  p_conversation_id uuid,
  p_user_id uuid,
  p_role text,
  p_kind text default null,
  p_text text default '',
  p_verdict_json jsonb default null,
  p_created_at timestamptz default now()
)
returns text
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_parent_owner uuid;
  v_existing_owner uuid;
begin
  select user_id into v_parent_owner
  from public.conversation
  where id = p_conversation_id;

  if not found or v_parent_owner <> p_user_id then
    raise exception 'parent ownership conflict' using errcode = '23505';
  end if;

  select user_id into v_existing_owner
  from public.conversation_message
  where id = p_id
  for update;

  if found and v_existing_owner <> p_user_id then
    raise exception 'ownership conflict: message owned by another account' using errcode = '23505';
  end if;

  insert into public.conversation_message (
    id, conversation_id, user_id, role, kind, text, verdict_json, created_at, updated_at
  ) values (
    p_id, p_conversation_id, p_user_id, p_role, p_kind, p_text, p_verdict_json, p_created_at, now()
  )
  on conflict (id) do update set
    role = excluded.role,
    kind = excluded.kind,
    text = excluded.text,
    verdict_json = excluded.verdict_json,
    updated_at = now()
  where conversation_message.user_id = p_user_id;

  if not found then
    raise exception 'ownership conflict: message owned by another account' using errcode = '23505';
  end if;

  return 'ok';
end;
$function$;

revoke execute on function public.upsert_conversation_message_atomic(uuid, uuid, uuid, text, text, text, jsonb, timestamptz) from public;
revoke execute on function public.upsert_conversation_message_atomic(uuid, uuid, uuid, text, text, text, jsonb, timestamptz) from anon;
revoke execute on function public.upsert_conversation_message_atomic(uuid, uuid, uuid, text, text, text, jsonb, timestamptz) from authenticated;
grant execute on function public.upsert_conversation_message_atomic(uuid, uuid, uuid, text, text, text, jsonb, timestamptz) to service_role;

-- ============================================================================
-- 2. monitoring_session & monitoring_checkpoint
-- ============================================================================

create table if not exists public.monitoring_session (
  id             text primary key,
  source_scan_id uuid not null references public.scan(id) on delete cascade,
  user_id        uuid not null references auth.users(id) on delete cascade,
  label          text,
  created_at     timestamptz not null,
  updated_at     timestamptz not null default now(),
  unique (source_scan_id, user_id)
);

create index if not exists monitoring_session_user_created_idx
  on public.monitoring_session (user_id, created_at desc);

create table if not exists public.monitoring_checkpoint (
  id             text primary key,
  session_id     text not null references public.monitoring_session(id) on delete cascade,
  user_id        uuid not null references auth.users(id) on delete cascade,
  day_number     int not null check (day_number in (5, 10)),
  scheduled_date timestamptz not null,
  completed_date timestamptz,
  observation    text check (observation in ('better', 'same', 'worse', 'unsure') or observation is null),
  note           text,
  updated_at     timestamptz not null default now(),
  unique (session_id, day_number)
);

create index if not exists monitoring_checkpoint_session_idx
  on public.monitoring_checkpoint (session_id, day_number);

-- ============================================================================
-- 3. user_preference
-- ============================================================================

create table if not exists public.user_preference (
  user_id        uuid primary key references auth.users(id) on delete cascade,
  language       text check (language in ('EN', 'FIL') or language is null),
  saved_location jsonb,
  use_location   boolean,
  ai_assistant   boolean,
  updated_at     timestamptz not null default now()
);

-- ============================================================================
-- 4. Grants & Row Level Security
-- ============================================================================

grant select, insert, update, delete on public.monitoring_session to authenticated;
grant select, insert, update, delete on public.monitoring_checkpoint to authenticated;
grant select, insert, update, delete on public.user_preference to authenticated;

revoke insert, update, delete on public.monitoring_session from anon;
revoke insert, update, delete on public.monitoring_checkpoint from anon;
revoke insert, update, delete on public.user_preference from anon;

alter table public.monitoring_session enable row level security;
alter table public.monitoring_checkpoint enable row level security;
alter table public.user_preference enable row level security;

do $$ begin
  create policy monitoring_session_select_own on public.monitoring_session
    for select using (auth.uid() is not null and user_id = auth.uid());
exception when duplicate_object then null; end $$;
do $$ begin
  create policy monitoring_session_insert_own on public.monitoring_session
    for insert with check (auth.uid() is not null and user_id = auth.uid());
exception when duplicate_object then null; end $$;
do $$ begin
  create policy monitoring_session_update_own on public.monitoring_session
    for update using (auth.uid() is not null and user_id = auth.uid())
    with check (auth.uid() is not null and user_id = auth.uid());
exception when duplicate_object then null; end $$;
do $$ begin
  create policy monitoring_session_delete_own on public.monitoring_session
    for delete using (auth.uid() is not null and user_id = auth.uid());
exception when duplicate_object then null; end $$;

do $$ begin
  create policy monitoring_checkpoint_select_own on public.monitoring_checkpoint
    for select using (
      auth.uid() is not null
      and user_id = auth.uid()
      and exists (
        select 1 from public.monitoring_session s
        where s.id = monitoring_checkpoint.session_id
          and s.user_id = auth.uid()
      )
    );
exception when duplicate_object then null; end $$;
do $$ begin
  create policy monitoring_checkpoint_insert_own on public.monitoring_checkpoint
    for insert with check (
      auth.uid() is not null
      and user_id = auth.uid()
      and exists (
        select 1 from public.monitoring_session s
        where s.id = monitoring_checkpoint.session_id
          and s.user_id = auth.uid()
      )
    );
exception when duplicate_object then null; end $$;
do $$ begin
  create policy monitoring_checkpoint_update_own on public.monitoring_checkpoint
    for update using (
      auth.uid() is not null
      and user_id = auth.uid()
      and exists (
        select 1 from public.monitoring_session s
        where s.id = monitoring_checkpoint.session_id
          and s.user_id = auth.uid()
      )
    )
    with check (
      auth.uid() is not null
      and user_id = auth.uid()
      and exists (
        select 1 from public.monitoring_session s
        where s.id = monitoring_checkpoint.session_id
          and s.user_id = auth.uid()
      )
    );
exception when duplicate_object then null; end $$;
do $$ begin
  create policy monitoring_checkpoint_delete_own on public.monitoring_checkpoint
    for delete using (
      auth.uid() is not null
      and user_id = auth.uid()
      and exists (
        select 1 from public.monitoring_session s
        where s.id = monitoring_checkpoint.session_id
          and s.user_id = auth.uid()
      )
    );
exception when duplicate_object then null; end $$;

do $$ begin
  create policy user_preference_select_own on public.user_preference
    for select using (auth.uid() is not null and user_id = auth.uid());
exception when duplicate_object then null; end $$;
do $$ begin
  create policy user_preference_insert_own on public.user_preference
    for insert with check (auth.uid() is not null and user_id = auth.uid());
exception when duplicate_object then null; end $$;
do $$ begin
  create policy user_preference_update_own on public.user_preference
    for update using (auth.uid() is not null and user_id = auth.uid())
    with check (auth.uid() is not null and user_id = auth.uid());
exception when duplicate_object then null; end $$;
do $$ begin
  create policy user_preference_delete_own on public.user_preference
    for delete using (auth.uid() is not null and user_id = auth.uid());
exception when duplicate_object then null; end $$;
