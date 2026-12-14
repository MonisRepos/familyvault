-- FamilyVault — Phase 1 schema
-- Run this once in the Supabase SQL editor (or with `supabase db push`).
--
-- Security model in one paragraph:
--   * Every row belongs to a family. Row-level security (RLS) makes the database
--     refuse any read/write by someone who is not a member of that family.
--   * Documents are PRIVATE by default. A document is visible to:
--       - whoever manages its owner profile (the owner themself, or the guardian/admin
--         of a managed profile such as a child),
--       - everyone in the family if `shared_with_family` is on,
--       - specific members it was shared with (document_shares),
--       - members granted a whole category of the owner's documents (category_shares).
--   * Family admins do NOT automatically see other adults' documents.
--   * Files live in a private storage bucket; storage RLS reuses the same rules.

------------------------------------------------------------------------------
-- Profiles (one per login)
------------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text check (char_length(full_name) <= 80),
  email text,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name')
  )
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

------------------------------------------------------------------------------
-- Families and members
------------------------------------------------------------------------------
create table public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  storage_quota_bytes bigint not null default 209715200, -- 200 MB per family
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- A member is either a real login (user_id set) or a "managed profile"
-- (user_id null) for a child or elder, looked after by a guardian (managed_by).
create table public.family_members (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  managed_by uuid references auth.users(id) on delete set null,
  display_name text not null check (char_length(display_name) between 1 and 60),
  relation text check (char_length(relation) <= 40),
  role text not null default 'member' check (role in ('admin', 'member')),
  created_at timestamptz not null default now(),
  unique (family_id, user_id)
);
create index on public.family_members (user_id);
create index on public.family_members (family_id);

create table public.invites (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  token text not null unique
    default replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''),
  label text check (char_length(label) <= 60),
  role text not null default 'member' check (role in ('admin', 'member')),
  created_by uuid references auth.users(id) on delete set null,
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_by uuid references auth.users(id) on delete set null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

------------------------------------------------------------------------------
-- Documents and sharing
------------------------------------------------------------------------------
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  owner_member_id uuid not null references public.family_members(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  category text not null check (category in
    ('identity','education','medical','financial','property','insurance','vehicle','other')),
  file_name text not null check (char_length(file_name) between 1 and 200),
  storage_path text not null unique,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 10485760),
  status text not null default 'pending' check (status in ('pending', 'ready')),
  expiry_date date,
  notes text check (char_length(notes) <= 1000),
  shared_with_family boolean not null default false,
  -- 'server' now; 'e2e' once end-to-end encryption lands (see document_keys).
  encryption text not null default 'server' check (encryption in ('server', 'e2e')),
  uploaded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.documents (family_id);
create index on public.documents (owner_member_id);

create table public.document_shares (
  document_id uuid not null references public.documents(id) on delete cascade,
  member_id uuid not null references public.family_members(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (document_id, member_id)
);
create index on public.document_shares (member_id);

-- "Mom can see all my Medical documents". grantee null = whole family.
-- category 'all' = every category.
create table public.category_shares (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  owner_member_id uuid not null references public.family_members(id) on delete cascade,
  category text not null check (category in
    ('all','identity','education','medical','financial','property','insurance','vehicle','other')),
  grantee_member_id uuid references public.family_members(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique nulls not distinct (owner_member_id, category, grantee_member_id)
);

-- Reserved for end-to-end encryption (Phase 4): each document's key, wrapped
-- with each viewer's public key. Unused in Phase 1.
create table public.document_keys (
  document_id uuid not null references public.documents(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  wrapped_key text not null,
  created_at timestamptz not null default now(),
  primary key (document_id, user_id)
);

------------------------------------------------------------------------------
-- Permission helpers (security definer so policies don't recurse)
------------------------------------------------------------------------------
create or replace function public.is_family_member(fid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from family_members where family_id = fid and user_id = auth.uid()
  );
$$;

create or replace function public.is_family_admin(fid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from family_members
    where family_id = fid and user_id = auth.uid() and role = 'admin'
  );
$$;

-- True if the caller IS this member, or looks after this managed profile
-- (as its guardian, or as a family admin).
create or replace function public.can_manage_member(mid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from family_members m
    where m.id = mid
      and public.is_family_member(m.family_id)
      and (
        m.user_id = auth.uid()
        or (m.user_id is null and (m.managed_by = auth.uid() or public.is_family_admin(m.family_id)))
      )
  );
$$;

-- True if a share granted to this member reaches the caller
-- (it is the caller, or a managed profile the caller guards).
create or replace function public.member_reaches_me(mid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from family_members g
    where g.id = mid
      and (g.user_id = auth.uid() or (g.user_id is null and g.managed_by = auth.uid()))
  );
$$;

create or replace function public.can_view_document(did uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from documents d
    where d.id = did
      and public.is_family_member(d.family_id)
      and (
        public.can_manage_member(d.owner_member_id)
        or d.shared_with_family
        or exists (
          select 1 from document_shares s
          where s.document_id = d.id and public.member_reaches_me(s.member_id)
        )
        or exists (
          select 1 from category_shares c
          where c.owner_member_id = d.owner_member_id
            and (c.category = d.category or c.category = 'all')
            and (c.grantee_member_id is null or public.member_reaches_me(c.grantee_member_id))
        )
      )
  );
$$;

create or replace function public.can_manage_document(did uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from documents d
    where d.id = did and public.can_manage_member(d.owner_member_id)
  );
$$;

------------------------------------------------------------------------------
-- Integrity triggers
------------------------------------------------------------------------------
create or replace function public.guard_family_members()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  other_admins int;
  other_users int;
begin
  if tg_op = 'UPDATE' then
    -- Internal clean-up (guardian left the family) skips the role checks.
    if coalesce(current_setting('familyvault.system', true), '') = 'on' then
      return new;
    end if;
    if new.family_id <> old.family_id or new.user_id is distinct from old.user_id then
      raise exception 'Cannot move a member to another family or account';
    end if;
    if new.role <> old.role then
      if not public.is_family_admin(old.family_id) then
        raise exception 'Only admins can change roles';
      end if;
      if new.role = 'admin' and new.user_id is null then
        raise exception 'Managed profiles cannot be admins';
      end if;
      if old.role = 'admin' then
        select count(*) into other_admins from family_members
          where family_id = old.family_id and role = 'admin' and id <> old.id;
        if other_admins = 0 then
          raise exception 'A family needs at least one admin. Make someone else admin first.';
        end if;
      end if;
    end if;
    if new.managed_by is distinct from old.managed_by and not public.is_family_admin(old.family_id) then
      raise exception 'Only admins can change who manages a profile';
    end if;
    return new;
  end if;

  if tg_op = 'DELETE' then
    -- Family itself is being deleted (cascade): allow.
    if not exists (select 1 from families where id = old.family_id) then
      return old;
    end if;
    if old.role = 'admin' then
      select count(*) into other_admins from family_members
        where family_id = old.family_id and role = 'admin' and id <> old.id;
      select count(*) into other_users from family_members
        where family_id = old.family_id and user_id is not null and id <> old.id;
      if other_admins = 0 and other_users > 0 then
        raise exception 'A family needs at least one admin. Make someone else admin first.';
      end if;
    end if;
    -- Profiles this person was guarding fall back to the admins.
    if old.user_id is not null then
      perform set_config('familyvault.system', 'on', true);
      update family_members set managed_by = null
        where family_id = old.family_id and managed_by = old.user_id;
      perform set_config('familyvault.system', 'off', true);
    end if;
    return old;
  end if;

  return new;
end $$;

create trigger family_members_guard_update
  before update on public.family_members
  for each row execute function public.guard_family_members();
create trigger family_members_guard_delete
  before delete on public.family_members
  for each row execute function public.guard_family_members();

create or replace function public.guard_documents()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if not exists (
      select 1 from family_members where id = new.owner_member_id and family_id = new.family_id
    ) then
      raise exception 'Owner is not in this family';
    end if;
    new.status := 'pending';
    new.encryption := 'server';
    new.uploaded_by := auth.uid();
    new.storage_path := new.family_id::text || '/' || new.id::text || '/'
      || regexp_replace(new.file_name, '[^A-Za-z0-9._-]', '_', 'g');
    return new;
  end if;

  -- UPDATE: file facts are immutable, except when finalize_document runs.
  if coalesce(current_setting('familyvault.finalizing', true), '') <> 'on' then
    new.size_bytes := old.size_bytes;
    new.status := old.status;
  end if;
  new.family_id := old.family_id;
  new.owner_member_id := old.owner_member_id;
  new.storage_path := old.storage_path;
  new.file_name := old.file_name;
  new.mime_type := old.mime_type;
  new.encryption := old.encryption;
  new.uploaded_by := old.uploaded_by;
  new.created_at := old.created_at;
  new.updated_at := now();
  return new;
end $$;

create trigger documents_guard
  before insert or update on public.documents
  for each row execute function public.guard_documents();

-- Shares must stay inside one family.
create or replace function public.guard_document_shares()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (
    select 1 from documents d join family_members m on m.family_id = d.family_id
    where d.id = new.document_id and m.id = new.member_id
  ) then
    raise exception 'Can only share with members of the same family';
  end if;
  return new;
end $$;
create trigger document_shares_guard
  before insert on public.document_shares
  for each row execute function public.guard_document_shares();

create or replace function public.guard_category_shares()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (
    select 1 from family_members where id = new.owner_member_id and family_id = new.family_id
  ) then
    raise exception 'Owner is not in this family';
  end if;
  if new.grantee_member_id is not null and not exists (
    select 1 from family_members where id = new.grantee_member_id and family_id = new.family_id
  ) then
    raise exception 'Can only share with members of the same family';
  end if;
  if new.grantee_member_id = new.owner_member_id then
    raise exception 'Cannot share with yourself';
  end if;
  return new;
end $$;
create trigger category_shares_guard
  before insert on public.category_shares
  for each row execute function public.guard_category_shares();

------------------------------------------------------------------------------
-- RPCs
------------------------------------------------------------------------------
create or replace function public.create_family(p_name text, p_display_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare fid uuid;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if (select count(*) from family_members where user_id = auth.uid() and role = 'admin') >= 5 then
    raise exception 'You can create at most 5 families';
  end if;
  insert into families (name, created_by) values (trim(p_name), auth.uid()) returning id into fid;
  insert into family_members (family_id, user_id, display_name, role)
    values (fid, auth.uid(), trim(p_display_name), 'admin');
  return fid;
end $$;

create or replace function public.get_invite(p_token text)
returns table (family_name text, invited_by text, label text, expired boolean, used boolean, already_member boolean)
language sql stable security definer set search_path = public as $$
  select f.name,
         (select m.display_name from family_members m
            where m.family_id = i.family_id and m.user_id = i.created_by limit 1),
         i.label,
         i.expires_at < now(),
         i.accepted_at is not null,
         exists (select 1 from family_members m where m.family_id = i.family_id and m.user_id = auth.uid())
  from invites i join families f on f.id = i.family_id
  where i.token = p_token;
$$;

create or replace function public.accept_invite(p_token text, p_display_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare inv invites%rowtype;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select * into inv from invites where token = p_token for update;
  if not found then raise exception 'Invite not found'; end if;
  if exists (select 1 from family_members where family_id = inv.family_id and user_id = auth.uid()) then
    return inv.family_id;
  end if;
  if inv.accepted_at is not null then raise exception 'This invite has already been used'; end if;
  if inv.expires_at < now() then raise exception 'This invite has expired'; end if;
  insert into family_members (family_id, user_id, display_name, role)
    values (inv.family_id, auth.uid(), trim(p_display_name), inv.role);
  update invites set accepted_by = auth.uid(), accepted_at = now() where id = inv.id;
  return inv.family_id;
end $$;

create or replace function public.family_storage_used(fid uuid)
returns bigint language sql stable security definer set search_path = public as $$
  select case when public.is_family_member(fid)
    then (select coalesce(sum(size_bytes), 0) from documents where family_id = fid)
    else 0 end;
$$;

-- Called after the browser has uploaded the file. Reads the real file size
-- from storage (never trusts the browser) and enforces the family quota.
create or replace function public.finalize_document(p_id uuid)
returns void language plpgsql security definer set search_path = public, storage as $$
declare
  d documents%rowtype;
  real_size bigint;
  used bigint;
  quota bigint;
begin
  select * into d from documents where id = p_id for update;
  if not found or not public.can_manage_member(d.owner_member_id) then
    raise exception 'Document not found';
  end if;
  if d.status = 'ready' then return; end if;

  select (o.metadata->>'size')::bigint into real_size
    from storage.objects o where o.bucket_id = 'documents' and o.name = d.storage_path;
  if real_size is null then raise exception 'Upload not found'; end if;

  select coalesce(sum(size_bytes), 0) into used
    from documents where family_id = d.family_id and id <> d.id;
  select storage_quota_bytes into quota from families where id = d.family_id;
  if used + real_size > quota then
    raise exception 'Family storage limit reached';
  end if;

  perform set_config('familyvault.finalizing', 'on', true);
  update documents set size_bytes = real_size, status = 'ready' where id = p_id;
  perform set_config('familyvault.finalizing', 'off', true);
end $$;

-- Quota check before upload starts (the real check happens in finalize_document).
create or replace function public.check_quota(fid uuid, p_size bigint)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_family_member(fid) and
    (select coalesce(sum(size_bytes), 0) from documents where family_id = fid) + p_size
      <= (select storage_quota_bytes from families where id = fid);
$$;

revoke execute on function public.finalize_document(uuid) from anon;
revoke execute on function public.create_family(text, text) from anon;
revoke execute on function public.accept_invite(text, text) from anon;
revoke execute on function public.get_invite(text) from anon;

------------------------------------------------------------------------------
-- Row-level security
------------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.families enable row level security;
alter table public.family_members enable row level security;
alter table public.invites enable row level security;
alter table public.documents enable row level security;
alter table public.document_shares enable row level security;
alter table public.category_shares enable row level security;
alter table public.document_keys enable row level security;

-- profiles
create policy "own profile read" on public.profiles for select using (id = auth.uid());
create policy "own profile update" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- families (created only through create_family)
create policy "members read family" on public.families for select using (public.is_family_member(id));
create policy "admins update family" on public.families for update
  using (public.is_family_admin(id)) with check (public.is_family_admin(id));
create policy "admins delete family" on public.families for delete using (public.is_family_admin(id));

-- family_members
create policy "members read members" on public.family_members for select
  using (public.is_family_member(family_id));
-- Admins add managed profiles only; real people join through invites.
create policy "admins add managed profiles" on public.family_members for insert
  with check (public.is_family_admin(family_id) and user_id is null and role = 'member');
create policy "admins or self update member" on public.family_members for update
  using (public.is_family_admin(family_id) or user_id = auth.uid())
  with check (public.is_family_admin(family_id) or user_id = auth.uid());
create policy "admins remove or self leave" on public.family_members for delete
  using (public.is_family_admin(family_id) or user_id = auth.uid());

-- invites
create policy "admins read invites" on public.invites for select using (public.is_family_admin(family_id));
create policy "admins create invites" on public.invites for insert
  with check (public.is_family_admin(family_id) and created_by = auth.uid());
create policy "admins delete invites" on public.invites for delete using (public.is_family_admin(family_id));

-- documents
create policy "view permitted documents" on public.documents for select
  using (public.can_view_document(id));
create policy "add own documents" on public.documents for insert
  with check (public.is_family_member(family_id) and public.can_manage_member(owner_member_id));
create policy "edit own documents" on public.documents for update
  using (public.can_manage_member(owner_member_id))
  with check (public.can_manage_member(owner_member_id));
create policy "delete own documents" on public.documents for delete
  using (public.can_manage_member(owner_member_id));

-- document_shares
create policy "read shares" on public.document_shares for select
  using (public.can_manage_document(document_id) or public.member_reaches_me(member_id));
create policy "owner adds shares" on public.document_shares for insert
  with check (public.can_manage_document(document_id));
create policy "owner removes shares" on public.document_shares for delete
  using (public.can_manage_document(document_id));

-- category_shares
create policy "members read category shares" on public.category_shares for select
  using (public.is_family_member(family_id));
create policy "owner adds category shares" on public.category_shares for insert
  with check (public.can_manage_member(owner_member_id));
create policy "owner removes category shares" on public.category_shares for delete
  using (public.can_manage_member(owner_member_id));

-- document_keys (Phase 4)
create policy "own keys" on public.document_keys for select using (user_id = auth.uid());

------------------------------------------------------------------------------
-- Storage: private bucket, 10 MB per file, PDFs and images only
------------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documents', 'documents', false, 10485760,
        array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create or replace function public.can_view_document_path(p text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from documents d where d.storage_path = p and public.can_view_document(d.id));
$$;

create or replace function public.can_upload_document_path(p text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from documents d
    where d.storage_path = p and d.status = 'pending' and public.can_manage_member(d.owner_member_id)
  );
$$;

create or replace function public.can_delete_document_path(p text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from documents d where d.storage_path = p and public.can_manage_member(d.owner_member_id)
  );
$$;

create policy "view permitted files" on storage.objects for select to authenticated
  using (bucket_id = 'documents' and public.can_view_document_path(name));
create policy "upload pending files" on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and public.can_upload_document_path(name));
create policy "delete own files" on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and public.can_delete_document_path(name));
