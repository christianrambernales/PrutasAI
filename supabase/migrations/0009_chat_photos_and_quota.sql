-- 0009_chat_photos_and_quota.sql
-- Adds signed-in AI Assistant photo sync columns, 7-day per-user photo quota log,
-- and private user-scoped Supabase Storage bucket ('chat-photos').

alter table public.conversation_message add column if not exists image_path text;
alter table public.conversation_message add column if not exists scan_summary text;

create table if not exists public.chat_photo_upload (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  image_path text,
  created_at timestamptz not null default now()
);

create index if not exists chat_photo_upload_user_created_idx
  on public.chat_photo_upload (user_id, created_at desc);

grant select on public.chat_photo_upload to authenticated;
revoke insert, update, delete on public.chat_photo_upload from anon;
revoke insert, update, delete on public.chat_photo_upload from authenticated;

alter table public.chat_photo_upload enable row level security;

drop policy if exists chat_photo_upload_select_own on public.chat_photo_upload;
create policy chat_photo_upload_select_own on public.chat_photo_upload
  for select using (auth.uid() is not null and user_id = auth.uid());

-- Private Supabase Storage bucket for signed-in AI Assistant chat photos (max 2 MB)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'chat-photos',
  'chat-photos',
  false,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 2097152,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists chat_photos_select_own on storage.objects;
create policy chat_photos_select_own on storage.objects
  for select to authenticated
  using (
    bucket_id = 'chat-photos'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists chat_photos_insert_own on storage.objects;
create policy chat_photos_insert_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'chat-photos'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists chat_photos_update_own on storage.objects;
create policy chat_photos_update_own on storage.objects
  for update to authenticated
  using (
    bucket_id = 'chat-photos'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'chat-photos'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists chat_photos_delete_own on storage.objects;
create policy chat_photos_delete_own on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'chat-photos'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Extend atomic message upsert with optional image_path and scan_summary
drop function if exists public.upsert_conversation_message_atomic(uuid, uuid, uuid, text, text, text, jsonb, timestamptz);

create or replace function public.upsert_conversation_message_atomic(
  p_id uuid,
  p_conversation_id uuid,
  p_user_id uuid,
  p_role text,
  p_kind text default null,
  p_text text default '',
  p_verdict_json jsonb default null,
  p_created_at timestamptz default now(),
  p_image_path text default null,
  p_scan_summary text default null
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
    id, conversation_id, user_id, role, kind, text, verdict_json, created_at, updated_at, image_path, scan_summary
  ) values (
    p_id, p_conversation_id, p_user_id, p_role, p_kind, p_text, p_verdict_json, p_created_at, now(), p_image_path, p_scan_summary
  )
  on conflict (id) do update set
    role = excluded.role,
    kind = excluded.kind,
    text = excluded.text,
    verdict_json = excluded.verdict_json,
    image_path = coalesce(excluded.image_path, conversation_message.image_path),
    scan_summary = coalesce(excluded.scan_summary, conversation_message.scan_summary),
    updated_at = now()
  where conversation_message.user_id = p_user_id;

  if not found then
    raise exception 'ownership conflict: message owned by another account' using errcode = '23505';
  end if;

  return 'ok';
end;
$function$;

revoke execute on function public.upsert_conversation_message_atomic(uuid, uuid, uuid, text, text, text, jsonb, timestamptz, text, text) from public;
revoke execute on function public.upsert_conversation_message_atomic(uuid, uuid, uuid, text, text, text, jsonb, timestamptz, text, text) from anon;
revoke execute on function public.upsert_conversation_message_atomic(uuid, uuid, uuid, text, text, text, jsonb, timestamptz, text, text) from authenticated;
grant execute on function public.upsert_conversation_message_atomic(uuid, uuid, uuid, text, text, text, jsonb, timestamptz, text, text) to service_role;
