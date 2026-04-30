insert into storage.buckets (id, name, public)
values
  ('textbooks', 'textbooks', true),
  ('audio', 'audio', true)
on conflict (id) do update
set public = excluded.public;

create policy "Public read textbooks"
on storage.objects for select
using (bucket_id = 'textbooks');

create policy "Public read audio"
on storage.objects for select
using (bucket_id = 'audio');

create policy "Anon upload textbooks"
on storage.objects for insert
with check (bucket_id = 'textbooks');

create policy "Anon upload audio"
on storage.objects for insert
with check (bucket_id = 'audio');

create policy "Anon update textbooks"
on storage.objects for update
using (bucket_id = 'textbooks')
with check (bucket_id = 'textbooks');

create policy "Anon update audio"
on storage.objects for update
using (bucket_id = 'audio')
with check (bucket_id = 'audio');
