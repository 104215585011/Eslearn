create table if not exists alphabet (
  id serial primary key,
  letter char(1) not null,
  name text not null,
  sound_description text,
  audio_path text,
  example_word text,
  example_translation text,
  sort_order int not null
);

create table if not exists syllable_rules (
  id serial primary key,
  rule_title text not null,
  rule_description text not null,
  example_words jsonb,
  sort_order int not null
);

create table if not exists practice_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  exercise_type text not null check (exercise_type in ('listen_identify', 'read_pronounce')),
  question_id int not null,
  is_correct boolean not null,
  created_at timestamptz default now()
);

insert into alphabet (
  letter,
  name,
  sound_description,
  audio_path,
  example_word,
  example_translation,
  sort_order
) values
  ('A', 'a', null, null, 'amigo', '朋友', 1),
  ('B', 'be', null, null, 'barco', '船', 2),
  ('C', 'ce', null, null, 'casa', '房子', 3),
  ('D', 'de', null, null, 'día', '日子', 4),
  ('E', 'e', null, null, 'escuela', '学校', 5),
  ('F', 'efe', null, null, 'familia', '家庭', 6),
  ('G', 'ge', null, null, 'gato', '猫', 7),
  ('H', 'hache', null, null, 'hola', '你好', 8),
  ('I', 'i', null, null, 'isla', '岛', 9),
  ('J', 'jota', null, null, 'jamón', '火腿', 10),
  ('K', 'ka', null, null, 'kilo', '公斤', 11),
  ('L', 'ele', null, null, 'libro', '书', 12),
  ('M', 'eme', null, null, 'mesa', '桌子', 13),
  ('N', 'ene', null, null, 'noche', '夜晚', 14),
  ('Ñ', 'eñe', null, null, 'niño', '男孩', 15),
  ('O', 'o', null, null, 'oso', '熊', 16),
  ('P', 'pe', null, null, 'pan', '面包', 17),
  ('Q', 'cu', null, null, 'queso', '奶酪', 18),
  ('R', 'erre', null, null, 'rosa', '玫瑰', 19),
  ('S', 'ese', null, null, 'sol', '太阳', 20),
  ('T', 'te', null, null, 'taza', '杯子', 21),
  ('U', 'u', null, null, 'uno', '一', 22),
  ('V', 'uve', null, null, 'vino', '葡萄酒', 23),
  ('W', 'uve doble', null, null, 'web', '网站', 24),
  ('X', 'equis', null, null, 'xilófono', '木琴', 25),
  ('Y', 'ye', null, null, 'yo', '我', 26),
  ('Z', 'zeta', null, null, 'zapato', '鞋', 27)
on conflict do nothing;

insert into syllable_rules (
  rule_title,
  rule_description,
  example_words,
  sort_order
) values
  (
    '开音节',
    '以元音结尾的音节通常清晰开放，西语单词里很常见。',
    '[{"word":"ca·sa"},{"word":"me·sa"},{"word":"a·mi·go"}]'::jsonb,
    1
  ),
  (
    '闭音节',
    '以辅音结尾的音节收束更明显，朗读时保持短促稳定。',
    '[{"word":"pan"},{"word":"sol"},{"word":"mar"}]'::jsonb,
    2
  ),
  (
    '二重元音',
    '弱元音 i/u 与另一个元音相连时，常合成一个音节。',
    '[{"word":"ciu·dad"},{"word":"bue·no"},{"word":"fue·go"}]'::jsonb,
    3
  ),
  (
    '重音规则',
    '以元音、n、s 结尾的词通常重读倒数第二个音节，其他结尾通常重读最后一个音节。',
    '[{"word":"ca·sa"},{"word":"ha·blar"},{"word":"es·pa·ñol"}]'::jsonb,
    4
  ),
  (
    '书面重音',
    '带重音符号的元音直接标明重读位置，优先按符号朗读。',
    '[{"word":"ca·fé"},{"word":"mú·si·ca"},{"word":"te·lé·fo·no"}]'::jsonb,
    5
  )
on conflict do nothing;
