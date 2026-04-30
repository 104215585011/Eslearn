alter table vocabulary add column if not exists user_id uuid references auth.users(id);
alter table page_markers add column if not exists user_id uuid references auth.users(id);
alter table reading_progress add column if not exists user_id uuid references auth.users(id);
alter table practice_records add column if not exists user_id uuid references auth.users(id);
alter table notes add column if not exists user_id uuid references auth.users(id);

alter table reading_progress drop constraint if exists reading_progress_unit_id_key;
alter table reading_progress drop constraint if exists reading_progress_user_unit_unique;
alter table reading_progress
  add constraint reading_progress_user_unit_unique unique(user_id, unit_id);

alter table vocabulary enable row level security;
alter table reading_progress enable row level security;
alter table practice_records enable row level security;
alter table notes enable row level security;
alter table page_markers enable row level security;
alter table units enable row level security;
alter table alphabet enable row level security;
alter table syllable_rules enable row level security;

drop policy if exists "Users see own vocabulary" on vocabulary;
create policy "Users see own vocabulary" on vocabulary
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users see own progress" on reading_progress;
create policy "Users see own progress" on reading_progress
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users see own practice" on practice_records;
create policy "Users see own practice" on practice_records
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users see own notes" on notes;
create policy "Users see own notes" on notes
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Audio triggers are public" on page_markers;
create policy "Audio triggers are public" on page_markers
  for select
  using (marker_type = 'audio_trigger');

drop policy if exists "Users manage own annotations" on page_markers;
create policy "Users manage own annotations" on page_markers
  for all
  using (marker_type = 'annotation' and auth.uid() = user_id)
  with check (marker_type = 'annotation' and auth.uid() = user_id);

drop policy if exists "Units are public read" on units;
create policy "Units are public read" on units
  for select
  using (true);

drop policy if exists "Alphabet is public read" on alphabet;
create policy "Alphabet is public read" on alphabet
  for select
  using (true);

drop policy if exists "Syllable rules are public read" on syllable_rules;
create policy "Syllable rules are public read" on syllable_rules
  for select
  using (true);
