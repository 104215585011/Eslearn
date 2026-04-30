export type Unit = {
  id: string;
  title: string;
  subtitle: string | null;
  pdf_path: string;
  total_pages: number | null;
  cover_color?: string | null;
  level?: string | null;
  estimated_minutes?: number | null;
  created_at: string | null;
};

export type MarkerType = "audio_trigger" | "annotation";

export type SelectionRect = {
  x_ratio: number;
  y_ratio: number;
  width_ratio: number;
  height_ratio: number;
};

export type SelectionData = {
  text: string;
  rects: SelectionRect[];
  bounding_rect: SelectionRect;
};

export type MarkerMetadata = {
  track_number?: string;
  audio_path?: string | null;
  confirmed?: boolean;
  annotation_type?: "sentence";
  label?: string;
  color?: string;
  text?: string;
  notes?: string;
  selection_data?: SelectionData;
};

export type PageMarker = {
  id: string;
  unit_id: string | null;
  page_num: number;
  marker_type: MarkerType;
  x_ratio: number;
  y_ratio: number;
  width_ratio: number | null;
  height_ratio: number | null;
  metadata: MarkerMetadata;
  created_at: string | null;
};

export type VocabularyEntry = {
  id: string;
  unit_id: string | null;
  page_num: number | null;
  word: string;
  definition: string | null;
  context_sentence: string | null;
  notes: string | null;
  selection_data: SelectionData | null;
  created_at: string | null;
};

export type UnitNote = {
  id: string;
  unit_id: string;
  free_note: Record<string, unknown> | null;
  summary: Record<string, unknown> | null;
  updated_at: string | null;
};

export type AlphabetLetter = {
  id: number;
  letter: string;
  name: string;
  sound_description: string | null;
  audio_path: string | null;
  example_word: string | null;
  example_translation: string | null;
  sort_order: number;
};

export type SyllableExample = {
  word: string;
  audio_path?: string | null;
};

export type SyllableRule = {
  id: number;
  rule_title: string;
  rule_description: string;
  example_words: SyllableExample[] | null;
  sort_order: number;
};

export type PracticeExerciseType = "listen_identify" | "read_pronounce";

export type PracticeRecord = {
  id: string;
  user_id: string | null;
  exercise_type: PracticeExerciseType;
  question_id: number;
  is_correct: boolean;
  created_at: string | null;
};

export type ReadingProgress = {
  id: string;
  user_id: string | null;
  unit_id: string | null;
  last_page: number | null;
  total_pages: number | null;
  updated_at: string | null;
};
