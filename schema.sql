-- =================================================================
-- MailMind Production Schema
-- Run in: Supabase Dashboard → SQL Editor → Run All
-- =================================================================

create extension if not exists "uuid-ossp";
create extension if not exists "pg_trgm";

-- ── PROFILES ──────────────────────────────────────────────────────
create table if not exists public.profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  email           text unique not null,
  full_name       text,
  plan            text not null default 'free' check (plan in ('free','pro')),
  ai_credits_used int not null default 0,
  ai_credits_max  int not null default 20,
  onboarded       boolean not null default false,
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

-- ── CONNECTED ACCOUNTS (IMAP/SMTP only) ─────────────────────────
create table if not exists public.connected_accounts (
  id              uuid primary key default uuid_generate_v4(),
  user_id         uuid not null references public.profiles(id) on delete cascade,
  email_address   text not null,
  display_name    text,
  imap_host       text not null,
  imap_port       int not null default 993,
  smtp_host       text not null,
  smtp_port       int not null default 587,
  password_enc    text not null,           -- base64 encoded; use Vault in prod
  is_active       boolean not null default true,
  last_synced_at  timestamptz,
  total_synced    int default 0,
  created_at      timestamptz default now(),
  unique (user_id, email_address)
);

-- ── EMAILS ────────────────────────────────────────────────────────
create table if not exists public.emails (
  id              uuid primary key default uuid_generate_v4(),
  account_id      uuid not null references public.connected_accounts(id) on delete cascade,
  user_id         uuid not null references public.profiles(id) on delete cascade,
  message_id      text not null,
  thread_id       text,
  subject         text not null default '(No Subject)',
  sender          text not null default '',
  sender_name     text default '',
  recipients      text[] default '{}',
  body_text       text default '',
  snippet         text default '',
  received_at     timestamptz,
  is_read         boolean default false,
  is_starred      boolean default false,
  is_archived     boolean default false,
  -- AI fields
  category        text check (category in ('Sales','Support','Personal','Finance','Newsletter','Spam','Other')),
  is_urgent       boolean default false,
  is_financial    boolean default false,
  is_sensitive    boolean default false,
  ai_processed    boolean default false,
  created_at      timestamptz default now(),
  unique (account_id, message_id)
);

create index if not exists idx_emails_user       on public.emails(user_id);
create index if not exists idx_emails_account    on public.emails(account_id);
create index if not exists idx_emails_received   on public.emails(received_at desc nulls last);
create index if not exists idx_emails_category   on public.emails(category);
create index if not exists idx_emails_urgent     on public.emails(is_urgent) where is_urgent = true;
create index if not exists idx_emails_unread     on public.emails(is_read) where is_read = false;
create index if not exists idx_emails_subject    on public.emails using gin(subject gin_trgm_ops);

-- ── DRAFTS ───────────────────────────────────────────────────────
create table if not exists public.drafts (
  id              uuid primary key default uuid_generate_v4(),
  email_id        uuid references public.emails(id) on delete cascade,
  account_id      uuid references public.connected_accounts(id),
  user_id         uuid not null references public.profiles(id) on delete cascade,
  to_address      text not null,
  subject         text not null,
  reply           text not null default '',
  short_reply     text default '',
  tone            text default 'professional',
  status          text not null default 'pending' check (status in ('pending','sent','discarded')),
  sent_at         timestamptz,
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

create index if not exists idx_drafts_user   on public.drafts(user_id);
create index if not exists idx_drafts_status on public.drafts(status);

-- ── LABELS ───────────────────────────────────────────────────────
create table if not exists public.labels (
  id        uuid primary key default uuid_generate_v4(),
  user_id   uuid not null references public.profiles(id) on delete cascade,
  name      text not null,
  color     text default '#6C63FF',
  created_at timestamptz default now(),
  unique (user_id, name)
);

create table if not exists public.email_labels (
  email_id  uuid references public.emails(id) on delete cascade,
  label_id  uuid references public.labels(id) on delete cascade,
  primary key (email_id, label_id)
);

-- ── AUTO updated_at ───────────────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

create trigger profiles_updated_at before update on public.profiles
  for each row execute procedure public.set_updated_at();
create trigger drafts_updated_at before update on public.drafts
  for each row execute procedure public.set_updated_at();

-- ── AUTO-CREATE PROFILE on signup ────────────────────────────────
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name')
  on conflict (id) do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ── ROW LEVEL SECURITY ────────────────────────────────────────────
alter table public.profiles           enable row level security;
alter table public.connected_accounts enable row level security;
alter table public.emails             enable row level security;
alter table public.drafts             enable row level security;
alter table public.labels             enable row level security;
alter table public.email_labels       enable row level security;

create policy "own_profile"   on public.profiles           for all using (auth.uid() = id);
create policy "own_accounts"  on public.connected_accounts for all using (auth.uid() = user_id);
create policy "own_emails"    on public.emails             for all using (auth.uid() = user_id);
create policy "own_drafts"    on public.drafts             for all using (auth.uid() = user_id);
create policy "own_labels"    on public.labels             for all using (auth.uid() = user_id);
create policy "own_el"        on public.email_labels       for all
  using (exists (select 1 from public.emails e where e.id = email_id and e.user_id = auth.uid()));
