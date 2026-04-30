update storage.buckets
set file_size_limit = 524288000
where id = 'textbooks';

update storage.buckets
set file_size_limit = 104857600
where id = 'audio';
