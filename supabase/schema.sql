-- Morning Ice Picks: run this in the Supabase SQL editor.
-- The app only talks to these tables from server code using the service-role key,
-- so Row Level Security is enabled with no public policies (everything else is denied).

create table if not exists slates (
  date         text primary key,            -- YYYY-MM-DD in the app time zone
  status       text not null check (status in ('draft', 'published')),
  published_at timestamptz,
  payload      jsonb not null,              -- full Slate (games, singles, parlays)
  updated_at   timestamptz not null default now()
);
create index if not exists slates_status_date_idx on slates (status, date desc);

create table if not exists graded_parlays (
  id      text primary key,                 -- e.g. 2026-11-25-NHL-anchor
  date    text not null,
  sport   text not null,
  tier    text not null check (tier in ('anchor', 'balanced', 'longshot')),
  result  text not null check (result in ('won', 'lost', 'push')),
  units   numeric not null,
  payload jsonb not null
);
create index if not exists graded_parlays_date_idx on graded_parlays (date desc);

create table if not exists push_subscriptions (
  endpoint   text primary key,
  payload    jsonb not null,
  created_at timestamptz not null default now()
);

alter table slates enable row level security;
alter table graded_parlays enable row level security;
alter table push_subscriptions enable row level security;

-- ---------------------------------------------------------------------------
-- Optional: exact-minute scheduling with Supabase pg_cron + pg_net.
-- Vercel Hobby cron is once/day with ~1 hour precision; this fires at 7:30 sharp.
-- pg_cron runs in UTC: 13:30 UTC = 7:30 AM CST. Add a 12:30 UTC job for daylight time
-- (the publish endpoint ignores calls outside the 7:30 AM local window, so both are safe).
--
-- create extension if not exists pg_cron;
-- create extension if not exists pg_net;
--
-- select cron.schedule('mip-prepare-1130', '30 11 * * *', $$
--   select net.http_get('https://YOUR-APP.vercel.app/api/cron/prepare?secret=YOUR_CRON_SECRET');
-- $$);
-- select cron.schedule('mip-publish-1230', '30 12 * * *', $$
--   select net.http_get('https://YOUR-APP.vercel.app/api/cron/publish?secret=YOUR_CRON_SECRET');
-- $$);
-- select cron.schedule('mip-publish-1330', '30 13 * * *', $$
--   select net.http_get('https://YOUR-APP.vercel.app/api/cron/publish?secret=YOUR_CRON_SECRET');
-- $$);
