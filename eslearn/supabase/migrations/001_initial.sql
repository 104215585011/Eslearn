-- 教材单元表
create table units (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text,
  pdf_path text not null,
  total_pages int,
  created_at timestamptz default now()
);

-- 页面交互点表（音频触发点、标注锚点都存这里）
create table page_markers (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid references units(id) on delete cascade,
  page_num int not null,
  marker_type text not null check (marker_type in ('audio_trigger', 'annotation')),
  x_ratio float not null,
  y_ratio float not null,
  width_ratio float,
  height_ratio float,
  metadata jsonb default '{}',
  created_at timestamptz default now()
);

-- 用户生词表（后续任务用，先建好）
create table vocabulary (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid references units(id),
  page_num int,
  word text not null,
  definition text,
  context_sentence text,
  notes text,
  created_at timestamptz default now()
);
