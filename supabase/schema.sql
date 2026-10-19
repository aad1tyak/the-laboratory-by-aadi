-- Public reading table. Writers can add and edit essays from the Supabase dashboard.
create table if not exists public.essays (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  subtitle text,
  excerpt text,
  body text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz not null default now(),
  reading_minutes integer,
  tags text[] not null default '{}',
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists essays_published_at_idx on public.essays (published_at desc) where status = 'published';
create index if not exists essays_tags_idx on public.essays using gin (tags);

alter table public.essays enable row level security;
grant select on public.essays to anon, authenticated;
drop policy if exists "Anyone can read published essays" on public.essays;
create policy "Anyone can read published essays"
  on public.essays for select to anon, authenticated
  using (status = 'published' and published_at <= now());

-- No browser write policy is created. Add/update essays in the Supabase dashboard;
-- keep secret/service_role keys out of the client and deployment's VITE_ variables.
