alter table vocabulary
  add column if not exists selection_data jsonb;

create table if not exists notes (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid references units(id) on delete cascade unique,
  free_note jsonb,
  summary jsonb,
  updated_at timestamptz default now()
);
