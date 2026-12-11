-- Public reading table. Posts are written by the authenticated Cloudflare publisher function.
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
  image_url text,
  image_alt text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.essays add column if not exists image_url text;
alter table public.essays add column if not exists image_alt text;

create index if not exists essays_published_at_idx on public.essays (published_at desc) where status = 'published';
create index if not exists essays_tags_idx on public.essays using gin (tags);

alter table public.essays enable row level security;
grant select on public.essays to anon, authenticated;
drop policy if exists "Anyone can read published essays" on public.essays;
create policy "Anyone can read published essays"
  on public.essays for select to anon, authenticated
  using (status = 'published' and published_at <= now());

-- Public image reads; uploads are performed only by the server-side publisher.
insert into storage.buckets (id, name, public)
values ('essay-images', 'essay-images', true)
on conflict (id) do update set public = true;

-- No browser write policy is created. Keep service_role keys out of VITE_ variables and browser code.
