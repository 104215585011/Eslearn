create table if not exists admin_users (
  user_id uuid primary key references auth.users(id),
  created_at timestamptz default now()
);

alter table admin_users enable row level security;

drop policy if exists "Admins can read admin users" on admin_users;
create policy "Admins can read admin users" on admin_users
  for select
  using (auth.uid() = user_id);
