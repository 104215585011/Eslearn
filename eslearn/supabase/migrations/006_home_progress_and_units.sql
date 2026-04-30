alter table units add column if not exists cover_color text default '#2E75B6';
alter table units add column if not exists level text default 'A1';
alter table units add column if not exists estimated_minutes int default 60;

create table if not exists reading_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  unit_id uuid references units(id) on delete cascade,
  last_page int default 1,
  total_pages int,
  updated_at timestamptz default now(),
  unique(unit_id)
);
