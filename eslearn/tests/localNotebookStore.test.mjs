import assert from "node:assert/strict";
import test from "node:test";

import {
  createLocalNotebookRecord,
  loadLocalNotebook,
  loadReadingProgress,
  saveLocalNotebook,
  saveReadingProgress,
} from "../lib/localNotebookStore.js";

function createMemoryStorage() {
  const values = new Map();

  return {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, String(value));
    },
    removeItem(key) {
      values.delete(key);
    },
  };
}

test("saves and loads notebook records per unit", () => {
  const storage = createMemoryStorage();
  const record = createLocalNotebookRecord("unit-1", {
    free_note: { type: "doc", content: [{ type: "paragraph" }] },
  });

  saveLocalNotebook(storage, record);

  assert.deepEqual(loadLocalNotebook(storage, "unit-1"), record);
  assert.equal(loadLocalNotebook(storage, "unit-2"), null);
});

test("keeps existing fields when saving one notebook field", () => {
  const storage = createMemoryStorage();
  saveLocalNotebook(
    storage,
    createLocalNotebookRecord("unit-1", {
      free_note: { type: "doc", content: [{ type: "paragraph" }] },
      summary: { type: "doc", content: [{ type: "heading", attrs: { level: 2 } }] },
    }),
  );

  saveLocalNotebook(
    storage,
    createLocalNotebookRecord("unit-1", {
      free_note: { type: "doc", content: [{ type: "blockquote" }] },
    }),
  );

  const loaded = loadLocalNotebook(storage, "unit-1");
  assert.deepEqual(loaded?.free_note, {
    type: "doc",
    content: [{ type: "blockquote" }],
  });
  assert.deepEqual(loaded?.summary, {
    type: "doc",
    content: [{ type: "heading", attrs: { level: 2 } }],
  });
});

test("saves and loads reading progress per unit", () => {
  const storage = createMemoryStorage();

  saveReadingProgress(storage, "unit-1", 7);

  assert.equal(loadReadingProgress(storage, "unit-1"), 7);
  assert.equal(loadReadingProgress(storage, "unit-2"), null);
});

test("ignores invalid reading progress pages", () => {
  const storage = createMemoryStorage();

  saveReadingProgress(storage, "unit-1", 0);
  saveReadingProgress(storage, "unit-2", Number.NaN);

  assert.equal(loadReadingProgress(storage, "unit-1"), null);
  assert.equal(loadReadingProgress(storage, "unit-2"), null);
});
