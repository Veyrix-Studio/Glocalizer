-- Account-owned organization; only the backend service role can access these objects.
create table public.project_folders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.users(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 60),
  created_at timestamptz not null default now()
);
create index project_folders_owner_idx on public.project_folders(owner_id, created_at, id);
create table public.project_library_settings (
  owner_id uuid primary key references public.users(id) on delete cascade,
  version integer not null default 0,
  views jsonb not null default '{}'
);
alter table public.project_folders enable row level security;
alter table public.project_library_settings enable row level security;
alter table public.projects add column folder_id uuid references public.project_folders(id) on delete set null;
alter table public.generation_projects add column folder_id uuid references public.project_folders(id) on delete set null;
create index projects_folder_idx on public.projects(folder_id) where folder_id is not null;
create index generation_projects_folder_idx on public.generation_projects(folder_id) where folder_id is not null;

create function public.library_snapshot(p_owner uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'version', coalesce((select version from project_library_settings where owner_id = p_owner), 0),
    'views', coalesce((select views from project_library_settings where owner_id = p_owner), '{}'::jsonb),
    'folders', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', name) order by created_at, id) from project_folders where owner_id = p_owner), '[]'::jsonb),
    'assignments', coalesce((select jsonb_object_agg(key, folder_id) from (
      select 'localization:' || id as key, folder_id from projects where owner_id = p_owner and folder_id is not null and deleting_at is null
      union all
      select 'generation:' || id, folder_id from generation_projects where owner_id = p_owner and folder_id is not null and deleting_at is null
    ) p), '{}'::jsonb)
  );
$$;

-- Serialize membership changes with order saves, including project creation/deletion.
create function public.library_project_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare owner uuid;
begin
  owner := case when tg_op = 'DELETE' then old.owner_id else new.owner_id end;
  if tg_op <> 'DELETE' and new.folder_id is not null and owner is null then
    raise sqlstate 'PT404' using message = 'Folder not found';
  end if;
  if owner is null or not exists(select 1 from users where id = owner) then
    if tg_op = 'DELETE' then return old; else return new; end if;
  end if;
  insert into project_library_settings(owner_id) values(owner) on conflict do nothing;
  perform 1 from project_library_settings where owner_id = owner for update;
  if tg_op <> 'DELETE' and new.folder_id is not null then
    perform 1 from project_folders where id = new.folder_id and owner_id = owner for key share;
    if not found then raise sqlstate 'PT404' using message = 'Folder not found'; end if;
  end if;
  if tg_op = 'DELETE' then return old; else return new; end if;
end;
$$;
create function public.library_project_changed() returns trigger
language plpgsql security definer set search_path = public as $$
declare owner uuid; project_key text; destination text; v_views jsonb; entry record; keys jsonb;
begin
  if tg_op = 'UPDATE' and old.folder_id is not distinct from new.folder_id then return null; end if;
  owner := case when tg_op = 'DELETE' then old.owner_id else new.owner_id end;
  if owner is null then return null; end if;
  project_key := (case when tg_table_name = 'projects' then 'localization:' else 'generation:' end) || (case when tg_op = 'DELETE' then old.id else new.id end);
  if tg_op <> 'DELETE' then destination := coalesce(new.folder_id::text, 'unfiled'); end if;
  select views into v_views from project_library_settings where owner_id = owner;
  if not found then return null; end if;
  for entry in select * from jsonb_each(v_views) loop
    if entry.value ? 'keys' then
      -- Moving between folders must not change the independent global order.
      if tg_op = 'UPDATE' and entry.key = 'all' then continue; end if;
      select coalesce(jsonb_agg(value order by ord), '[]'::jsonb) into keys
        from jsonb_array_elements_text(entry.value->'keys') with ordinality a(value, ord) where value <> project_key;
      if tg_op <> 'DELETE' and (entry.key = destination or (tg_op = 'INSERT' and entry.key = 'all')) then
        keys := jsonb_build_array(project_key) || keys;
      end if;
      v_views := jsonb_set(v_views, array[entry.key, 'keys'], keys);
    end if;
  end loop;
  update project_library_settings set views = v_views, version = version + 1 where owner_id = owner;
  return null;
end;
$$;
create trigger projects_library_guard before insert or delete or update of folder_id on public.projects for each row execute function public.library_project_guard();
create trigger generation_library_guard before insert or delete or update of folder_id on public.generation_projects for each row execute function public.library_project_guard();
create trigger projects_library_changed after insert or delete or update of folder_id on public.projects for each row execute function public.library_project_changed();
create trigger generation_library_changed after insert or delete or update of folder_id on public.generation_projects for each row execute function public.library_project_changed();

create function public.library_change(p_owner uuid, p_version integer, p_command jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare current_version integer; action text := p_command->>'action'; folder uuid; project_key text; scope text; keys jsonb; valid_count integer;
begin
  -- Match the existing deletion/queue guards: owner lock precedes library and project locks.
  perform 1 from users where id = p_owner and deleting_at is null for update;
  if not found then raise sqlstate 'PT404' using message = 'Account not found'; end if;
  insert into project_library_settings(owner_id) values(p_owner) on conflict do nothing;
  select version into current_version from project_library_settings where owner_id = p_owner for update;
  if current_version <> p_version then raise sqlstate 'PT409' using message = 'Library changed'; end if;
  if action in ('rename', 'delete', 'move') then
    folder := (p_command->>'folderId')::uuid;
    if folder is not null and not exists(select 1 from project_folders where id = folder and owner_id = p_owner) then
      raise sqlstate 'PT404' using message = 'Folder not found';
    end if;
  end if;
  if action = 'create' then
    insert into project_folders(owner_id, name) values(p_owner, btrim(p_command->>'name'));
  elsif action = 'rename' then
    update project_folders set name = btrim(p_command->>'name') where id = folder and owner_id = p_owner;
    if not found then raise sqlstate 'PT404' using message = 'Folder not found'; end if;
  elsif action = 'delete' then
    delete from project_folders where id = folder and owner_id = p_owner;
    if not found then raise sqlstate 'PT404' using message = 'Folder not found'; end if;
    update project_library_settings set views = views - folder::text where owner_id = p_owner;
  elsif action = 'move' then
    project_key := p_command->>'key';
    if split_part(project_key, ':', 1) = 'localization' then
      update projects set folder_id = folder where id = split_part(project_key, ':', 2)::uuid and owner_id = p_owner and deleting_at is null;
    elsif split_part(project_key, ':', 1) = 'generation' then
      update generation_projects set folder_id = folder where id = split_part(project_key, ':', 2)::uuid and owner_id = p_owner and deleting_at is null;
    else raise sqlstate 'PT400' using message = 'Invalid project';
    end if;
    if not found then raise sqlstate 'PT404' using message = 'Project not found'; end if;
  elsif action = 'view' then
    scope := p_command->>'scope';
    if scope not in ('all', 'unfiled') and not exists(select 1 from project_folders where id::text = scope and owner_id = p_owner) then
      raise sqlstate 'PT404' using message = 'Folder not found';
    end if;
    if p_command->>'sort' not in ('newest', 'oldest', 'name', 'custom') then raise sqlstate 'PT400' using message = 'Invalid sort'; end if;
    keys := p_command->'keys';
    if keys is not null then
      select count(distinct k.value) into valid_count from jsonb_array_elements_text(keys) k(value) join (
        select 'localization:' || id as key, folder_id from projects where owner_id = p_owner and deleting_at is null
        union all select 'generation:' || id, folder_id from generation_projects where owner_id = p_owner and deleting_at is null
      ) p on p.key = k.value
      where scope = 'all' or (scope = 'unfiled' and p.folder_id is null) or p.folder_id::text = scope;
      if valid_count <> jsonb_array_length(keys) then raise sqlstate 'PT409' using message = 'Project membership changed'; end if;
    end if;
    update project_library_settings set views = jsonb_set(views, array[scope],
      jsonb_build_object('sort', p_command->>'sort') ||
      case when keys is not null then jsonb_build_object('keys', keys)
        when views->scope ? 'keys' then jsonb_build_object('keys', views->scope->'keys') else '{}'::jsonb end)
    where owner_id = p_owner;
  else raise sqlstate 'PT400' using message = 'Invalid action';
  end if;
  update project_library_settings set version = version + 1 where owner_id = p_owner;
  return library_snapshot(p_owner);
end;
$$;
revoke all on function public.library_snapshot(uuid), public.library_change(uuid, integer, jsonb), public.library_project_guard(), public.library_project_changed() from public, anon, authenticated;
grant execute on function public.library_snapshot(uuid), public.library_change(uuid, integer, jsonb) to service_role;
