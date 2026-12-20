-- 選挙特設ページ設定テーブル・候補者テーブル作成
create table if not exists public.election_settings (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  is_published boolean not null default false,
  show_on_top boolean not null default false,
  notice_date date,
  early_voting_start date,
  early_voting_end date,
  voting_date date,
  policy_note text not null default '',
  issue_fields jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.election_candidates (
  id uuid primary key default gen_random_uuid(),
  election_id uuid not null references public.election_settings(id) on delete cascade,
  election_slug text not null references public.election_settings(slug) on update cascade,
  district text,
  name text not null,
  kana text not null default '',
  age integer,
  status text not null default '新人',
  party_support text not null default '',
  profile_summary text not null default '',
  policy_tags text[] not null default '{}',
  avatar_url text,
  social_links jsonb not null default '[]'::jsonb,
  source_category text not null default 'press' check (source_category in ('press', 'gazette', 'hybrid')),
  gazette_url text,
  gazette_published_at date,
  press_summary text not null default '',
  press_sources jsonb not null default '[]'::jsonb,
  is_ai_summarized boolean not null default false,
  issue_answers jsonb not null default '{}'::jsonb,
  contact_status text not null default '未依頼',
  direct_headline text not null default '',
  direct_answers jsonb not null default '{}'::jsonb,
  answered_at date,
  official_url text,
  sns_url text,
  source_note text,
  election_result text not null default 'none' check (election_result in ('none', 'projected', 'elected', 'uncontested')),
  vote_count integer check (vote_count is null or vote_count >= 0),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_election_candidates_election_id on public.election_candidates (election_id);
create index if not exists idx_election_candidates_election_slug on public.election_candidates (election_slug);
create index if not exists idx_election_candidates_published on public.election_candidates (is_published, kana);

alter table public.election_settings enable row level security;
alter table public.election_candidates enable row level security;

grant all on table public.election_settings to service_role;
grant all on table public.election_candidates to service_role;
