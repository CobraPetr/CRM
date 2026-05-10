-- Phase 1: identity, workspace model, core CRM tables, domain_events, audit_log, RLS.
-- Service role bypasses RLS on Supabase; authenticated users are constrained below.

-- ---------------------------------------------------------------------------
-- Helpers: role ordering (text avoids brittle enum migrations in early phases)
-- ---------------------------------------------------------------------------

create or replace function public.role_rank(r text)
returns int
language sql
immutable
as $$
  select case r
    when 'integration_service' then 0
    when 'viewer' then 10
    when 'operator' then 20
    when 'manager' then 30
    when 'workspace_admin' then 40
    when 'org_owner' then 50
    else 0
  end;
$$;

comment on function public.role_rank is 'Ordering for membership roles; higher can do more.';

create or replace function public.current_user_id()
returns uuid
language sql
stable
security invoker
set search_path = public, auth
as $$
  select auth.uid();
$$;

-- Optional JWT stub: set primary_org_id in app_metadata via Auth hook later.
create or replace function public.current_org_id()
returns uuid
language sql
stable
security invoker
set search_path = public, auth
as $$
  select nullif((auth.jwt() -> 'app_metadata' ->> 'primary_org_id'), '')::uuid;
$$;

create or replace function public.is_workspace_member(_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.memberships m
    where m.workspace_id = _workspace_id
      and m.user_id = auth.uid()
  );
$$;

create or replace function public.is_org_member(_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.memberships m
    inner join public.workspaces w on w.id = m.workspace_id
    where m.user_id = auth.uid()
      and w.org_id = _org_id
  );
$$;

create or replace function public.has_workspace_role(_workspace_id uuid, _min_role text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.memberships m
    where m.workspace_id = _workspace_id
      and m.user_id = auth.uid()
      and public.role_rank(m.role) >= public.role_rank(_min_role)
  );
$$;

create or replace function public.has_org_role(_org_id uuid, _min_role text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.memberships m
    inner join public.workspaces w on w.id = m.workspace_id
    where m.user_id = auth.uid()
      and w.org_id = _org_id
      and public.role_rank(m.role) >= public.role_rank(_min_role)
  );
$$;

-- ---------------------------------------------------------------------------
-- updated_at + org/workspace consistency
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.enforce_workspace_org_match()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.workspace_id is null then
    raise exception 'workspace_id is required';
  end if;
  if not exists (
    select 1
    from public.workspaces w
    where w.id = new.workspace_id
      and w.org_id = new.org_id
  ) then
    raise exception 'org_id does not match workspace';
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id),
  updated_by uuid references auth.users (id)
);

create trigger organizations_set_updated_at
  before update on public.organizations
  for each row execute procedure public.set_updated_at();

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  slug text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id),
  updated_by uuid references auth.users (id),
  unique (org_id, slug)
);

create trigger workspaces_set_updated_at
  before update on public.workspaces
  for each row execute procedure public.set_updated_at();

create table public.memberships (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'viewer' check (
    role in (
      'org_owner',
      'workspace_admin',
      'manager',
      'operator',
      'viewer',
      'integration_service'
    )
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);

create trigger memberships_set_updated_at
  before update on public.memberships
  for each row execute procedure public.set_updated_at();

create index memberships_user_id_idx on public.memberships (user_id);
create index memberships_workspace_id_idx on public.memberships (workspace_id);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute procedure public.set_updated_at();

create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null,
  industry text,
  website text,
  version int not null default 1,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id),
  updated_by uuid references auth.users (id)
);

create trigger accounts_set_updated_at
  before update on public.accounts
  for each row execute procedure public.set_updated_at();

create trigger accounts_enforce_org_workspace
  before insert or update on public.accounts
  for each row execute procedure public.enforce_workspace_org_match();

create index accounts_workspace_id_idx on public.accounts (workspace_id) where deleted_at is null;

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  account_id uuid references public.accounts (id) on delete set null,
  email text,
  first_name text,
  last_name text,
  phone text,
  version int not null default 1,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id),
  updated_by uuid references auth.users (id)
);

create trigger contacts_set_updated_at
  before update on public.contacts
  for each row execute procedure public.set_updated_at();

create trigger contacts_enforce_org_workspace
  before insert or update on public.contacts
  for each row execute procedure public.enforce_workspace_org_match();

create index contacts_workspace_id_idx on public.contacts (workspace_id) where deleted_at is null;
create index contacts_account_id_idx on public.contacts (account_id) where deleted_at is null;

create table public.deals (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  account_id uuid references public.accounts (id) on delete set null,
  name text not null,
  amount numeric(18, 2),
  currency text default 'USD',
  stage text,
  status text default 'open',
  version int not null default 1,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id),
  updated_by uuid references auth.users (id)
);

create trigger deals_set_updated_at
  before update on public.deals
  for each row execute procedure public.set_updated_at();

create trigger deals_enforce_org_workspace
  before insert or update on public.deals
  for each row execute procedure public.enforce_workspace_org_match();

create index deals_workspace_id_idx on public.deals (workspace_id) where deleted_at is null;

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  title text not null,
  description text,
  status text not null default 'open',
  due_at timestamptz,
  assignee_id uuid references auth.users (id),
  account_id uuid references public.accounts (id) on delete set null,
  deal_id uuid references public.deals (id) on delete set null,
  version int not null default 1,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id),
  updated_by uuid references auth.users (id)
);

create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute procedure public.set_updated_at();

create trigger tasks_enforce_org_workspace
  before insert or update on public.tasks
  for each row execute procedure public.enforce_workspace_org_match();

create index tasks_workspace_id_idx on public.tasks (workspace_id) where deleted_at is null;
create index tasks_assignee_id_idx on public.tasks (assignee_id) where deleted_at is null;

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  activity_type text not null,
  body text,
  metadata jsonb not null default '{}',
  occurred_at timestamptz not null default now(),
  account_id uuid references public.accounts (id) on delete set null,
  contact_id uuid references public.contacts (id) on delete set null,
  deal_id uuid references public.deals (id) on delete set null,
  version int not null default 1,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id),
  updated_by uuid references auth.users (id)
);

create trigger activities_set_updated_at
  before update on public.activities
  for each row execute procedure public.set_updated_at();

create trigger activities_enforce_org_workspace
  before insert or update on public.activities
  for each row execute procedure public.enforce_workspace_org_match();

create index activities_workspace_id_idx on public.activities (workspace_id) where deleted_at is null;
create index activities_occurred_at_idx on public.activities (occurred_at desc);

create table public.follow_ups (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  scheduled_for timestamptz not null,
  status text not null default 'scheduled',
  notes text,
  task_id uuid references public.tasks (id) on delete set null,
  contact_id uuid references public.contacts (id) on delete set null,
  deal_id uuid references public.deals (id) on delete set null,
  version int not null default 1,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id),
  updated_by uuid references auth.users (id)
);

create trigger follow_ups_set_updated_at
  before update on public.follow_ups
  for each row execute procedure public.set_updated_at();

create trigger follow_ups_enforce_org_workspace
  before insert or update on public.follow_ups
  for each row execute procedure public.enforce_workspace_org_match();

create index follow_ups_workspace_scheduled_idx
  on public.follow_ups (workspace_id, scheduled_for)
  where deleted_at is null;

create table public.domain_events (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  actor_id uuid references auth.users (id),
  entity_type text not null,
  entity_id uuid not null,
  event_type text not null,
  version int not null default 1,
  payload jsonb not null default '{}',
  occurred_at timestamptz not null default now()
);

create trigger domain_events_enforce_org_workspace
  before insert on public.domain_events
  for each row execute procedure public.enforce_workspace_org_match();

create index domain_events_workspace_occurred_idx
  on public.domain_events (workspace_id, occurred_at desc);

create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  actor_id uuid references auth.users (id),
  action text not null,
  entity_type text not null,
  entity_id uuid not null,
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz not null default now()
);

create trigger audit_log_enforce_org_workspace
  before insert on public.audit_log
  for each row execute procedure public.enforce_workspace_org_match();

create index audit_log_workspace_created_idx
  on public.audit_log (workspace_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Auth: profile row per user
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------

alter table public.organizations enable row level security;
alter table public.workspaces enable row level security;
alter table public.memberships enable row level security;
alter table public.profiles enable row level security;
alter table public.accounts enable row level security;
alter table public.contacts enable row level security;
alter table public.deals enable row level security;
alter table public.tasks enable row level security;
alter table public.activities enable row level security;
alter table public.follow_ups enable row level security;
alter table public.domain_events enable row level security;
alter table public.audit_log enable row level security;

-- organizations
create policy organizations_select_member
  on public.organizations for select
  using (public.is_org_member(id));

create policy organizations_update_org_owner
  on public.organizations for update
  using (public.has_org_role(id, 'org_owner'))
  with check (public.has_org_role(id, 'org_owner'));

-- workspaces
create policy workspaces_select_org_member
  on public.workspaces for select
  using (public.is_org_member(org_id));

create policy workspaces_insert_org_owner
  on public.workspaces for insert
  with check (public.has_org_role(org_id, 'org_owner'));

create policy workspaces_update_admin
  on public.workspaces for update
  using (
    public.has_org_role(org_id, 'org_owner')
    or public.has_workspace_role(id, 'workspace_admin')
  )
  with check (
    public.has_org_role(org_id, 'org_owner')
    or public.has_workspace_role(id, 'workspace_admin')
  );

create policy workspaces_delete_org_owner
  on public.workspaces for delete
  using (public.has_org_role(org_id, 'org_owner'));

-- memberships
create policy memberships_select_peer
  on public.memberships for select
  using (public.is_workspace_member(workspace_id));

create policy memberships_write_elevated
  on public.memberships for insert
  with check (
    public.has_workspace_role(workspace_id, 'workspace_admin')
    or public.has_org_role((select w.org_id from public.workspaces w where w.id = workspace_id), 'org_owner')
  );

create policy memberships_update_elevated
  on public.memberships for update
  using (
    public.has_workspace_role(workspace_id, 'workspace_admin')
    or public.has_org_role((select w.org_id from public.workspaces w where w.id = workspace_id), 'org_owner')
  )
  with check (
    public.has_workspace_role(workspace_id, 'workspace_admin')
    or public.has_org_role((select w.org_id from public.workspaces w where w.id = workspace_id), 'org_owner')
  );

create policy memberships_delete_elevated
  on public.memberships for delete
  using (
    public.has_workspace_role(workspace_id, 'workspace_admin')
    or public.has_org_role((select w.org_id from public.workspaces w where w.id = workspace_id), 'org_owner')
  );

-- profiles
create policy profiles_select_visible
  on public.profiles for select
  using (
    id = public.current_user_id()
    or exists (
      select 1
      from public.memberships my
      inner join public.memberships peer on peer.workspace_id = my.workspace_id
      where my.user_id = public.current_user_id()
        and peer.user_id = id
    )
  );

create policy profiles_update_self
  on public.profiles for update
  using (id = public.current_user_id())
  with check (id = public.current_user_id());

-- CRM tables: member read; operator+ mutate; manager+ hard-delete
create policy accounts_select_member
  on public.accounts for select
  using (public.is_workspace_member(workspace_id) and deleted_at is null);

create policy accounts_insert_member
  on public.accounts for insert
  with check (public.is_workspace_member(workspace_id));

create policy accounts_update_operator
  on public.accounts for update
  using (public.has_workspace_role(workspace_id, 'operator'))
  with check (public.has_workspace_role(workspace_id, 'operator'));

create policy accounts_delete_manager
  on public.accounts for delete
  using (public.has_workspace_role(workspace_id, 'manager'));

create policy contacts_select_member
  on public.contacts for select
  using (public.is_workspace_member(workspace_id) and deleted_at is null);

create policy contacts_insert_member
  on public.contacts for insert
  with check (public.is_workspace_member(workspace_id));

create policy contacts_update_operator
  on public.contacts for update
  using (public.has_workspace_role(workspace_id, 'operator'))
  with check (public.has_workspace_role(workspace_id, 'operator'));

create policy contacts_delete_manager
  on public.contacts for delete
  using (public.has_workspace_role(workspace_id, 'manager'));

create policy deals_select_member
  on public.deals for select
  using (public.is_workspace_member(workspace_id) and deleted_at is null);

create policy deals_insert_member
  on public.deals for insert
  with check (public.is_workspace_member(workspace_id));

create policy deals_update_operator
  on public.deals for update
  using (public.has_workspace_role(workspace_id, 'operator'))
  with check (public.has_workspace_role(workspace_id, 'operator'));

create policy deals_delete_manager
  on public.deals for delete
  using (public.has_workspace_role(workspace_id, 'manager'));

create policy tasks_select_member
  on public.tasks for select
  using (public.is_workspace_member(workspace_id) and deleted_at is null);

create policy tasks_insert_member
  on public.tasks for insert
  with check (public.is_workspace_member(workspace_id));

create policy tasks_update_operator
  on public.tasks for update
  using (public.has_workspace_role(workspace_id, 'operator'))
  with check (public.has_workspace_role(workspace_id, 'operator'));

create policy tasks_delete_manager
  on public.tasks for delete
  using (public.has_workspace_role(workspace_id, 'manager'));

create policy activities_select_member
  on public.activities for select
  using (public.is_workspace_member(workspace_id) and deleted_at is null);

create policy activities_insert_member
  on public.activities for insert
  with check (public.is_workspace_member(workspace_id));

create policy activities_update_operator
  on public.activities for update
  using (public.has_workspace_role(workspace_id, 'operator'))
  with check (public.has_workspace_role(workspace_id, 'operator'));

create policy activities_delete_admin
  on public.activities for delete
  using (public.has_workspace_role(workspace_id, 'workspace_admin'));

create policy follow_ups_select_member
  on public.follow_ups for select
  using (public.is_workspace_member(workspace_id) and deleted_at is null);

create policy follow_ups_insert_member
  on public.follow_ups for insert
  with check (public.is_workspace_member(workspace_id));

create policy follow_ups_update_operator
  on public.follow_ups for update
  using (public.has_workspace_role(workspace_id, 'operator'))
  with check (public.has_workspace_role(workspace_id, 'operator'));

create policy follow_ups_delete_manager
  on public.follow_ups for delete
  using (public.has_workspace_role(workspace_id, 'manager'));

-- domain_events + audit_log: authenticated has no policies (service_role only)
-- audit_log: workspace admins may read
create policy audit_log_select_admin
  on public.audit_log for select
  using (public.has_workspace_role(workspace_id, 'workspace_admin'));
