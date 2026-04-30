const STORAGE_KEY = "eslearn.localNotebook.v1";

function readStore(storage) {
  const raw = storage.getItem(STORAGE_KEY);
  if (!raw) {
    return {
      notes: {},
      vocabulary: {},
      annotations: {},
      readingProgress: {},
    };
  }

  try {
    const parsed = JSON.parse(raw);
    return {
      notes: parsed.notes && typeof parsed.notes === "object" ? parsed.notes : {},
      vocabulary:
        parsed.vocabulary && typeof parsed.vocabulary === "object"
          ? parsed.vocabulary
          : {},
      annotations:
        parsed.annotations && typeof parsed.annotations === "object"
          ? parsed.annotations
          : {},
      readingProgress:
        parsed.readingProgress && typeof parsed.readingProgress === "object"
          ? parsed.readingProgress
          : {},
    };
  } catch {
    return {
      notes: {},
      vocabulary: {},
      annotations: {},
      readingProgress: {},
    };
  }
}

function writeStore(storage, store) {
  storage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function uniqueId(prefix) {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }

  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function createLocalNotebookRecord(unitId, fields) {
  return {
    id: `local-note-${unitId}`,
    unit_id: unitId,
    ...fields,
    updated_at: new Date().toISOString(),
  };
}

export function loadLocalNotebook(storage, unitId) {
  return readStore(storage).notes[unitId] ?? null;
}

export function saveLocalNotebook(storage, record) {
  const store = readStore(storage);
  const previous = store.notes[record.unit_id] ?? {
    id: `local-note-${record.unit_id}`,
    unit_id: record.unit_id,
  };

  store.notes[record.unit_id] = {
    ...previous,
    ...Object.fromEntries(
      Object.entries(record).filter(([, value]) => value !== undefined),
    ),
  };
  writeStore(storage, store);
}

export function createLocalVocabularyEntry({
  unitId,
  pageNum,
  word,
  definition,
  contextSentence,
  notes,
  selectionData,
}) {
  return {
    id: uniqueId("local-vocabulary"),
    unit_id: unitId,
    page_num: pageNum,
    word,
    definition,
    context_sentence: contextSentence,
    notes,
    selection_data: selectionData,
    created_at: new Date().toISOString(),
  };
}

export function loadLocalVocabulary(storage, unitId) {
  return readStore(storage).vocabulary[unitId] ?? [];
}

export function saveLocalVocabularyEntry(storage, entry) {
  const store = readStore(storage);
  const entries = store.vocabulary[entry.unit_id] ?? [];
  store.vocabulary[entry.unit_id] = [...entries, entry];
  writeStore(storage, store);
}

export function createLocalAnnotationMarker({
  unitId,
  pageNum,
  bounds,
  label,
  color,
  text,
  notes,
  selectionData,
}) {
  return {
    id: uniqueId("local-annotation"),
    unit_id: unitId,
    page_num: pageNum,
    marker_type: "annotation",
    x_ratio: bounds.x_ratio,
    y_ratio: bounds.y_ratio,
    width_ratio: bounds.width_ratio,
    height_ratio: bounds.height_ratio,
    metadata: {
      annotation_type: "sentence",
      label,
      color,
      text,
      notes,
      selection_data: selectionData,
    },
    created_at: new Date().toISOString(),
  };
}

export function loadLocalAnnotations(storage, unitId) {
  return readStore(storage).annotations[unitId] ?? [];
}

export function saveLocalAnnotation(storage, marker) {
  const store = readStore(storage);
  const entries = store.annotations[marker.unit_id] ?? [];
  store.annotations[marker.unit_id] = [...entries, marker];
  writeStore(storage, store);
}

export function loadReadingProgress(storage, unitId) {
  const pageNum = readStore(storage).readingProgress[unitId]?.page_num;
  return Number.isInteger(pageNum) && pageNum > 0 ? pageNum : null;
}

export function saveReadingProgress(storage, unitId, pageNum) {
  if (!Number.isInteger(pageNum) || pageNum < 1) {
    return;
  }

  const store = readStore(storage);
  store.readingProgress[unitId] = {
    unit_id: unitId,
    page_num: pageNum,
    updated_at: new Date().toISOString(),
  };
  writeStore(storage, store);
}
