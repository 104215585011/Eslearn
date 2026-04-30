import assert from "node:assert/strict";
import test from "node:test";

import { buildHomeSummary, buildUnitCards } from "../lib/homeProgress.js";

const units = [
  { id: "u1", title: "Unidad 1", subtitle: "Hola", total_pages: 10, level: "A1", cover_color: "#2E75B6", estimated_minutes: 60 },
  { id: "u2", title: "Unidad 2", subtitle: "Casa", total_pages: 12, level: "A1", cover_color: "#14B8A6", estimated_minutes: 75 },
];

test("builds unit cards with progress, vocab count, and note state", () => {
  const cards = buildUnitCards({
    units,
    progress: [{ unit_id: "u1", last_page: 4, updated_at: "2026-04-30T00:00:00Z" }],
    vocabulary: [{ unit_id: "u1" }, { unit_id: "u1" }, { unit_id: "u2" }],
    notes: [{ unit_id: "u1", free_note: { content: [{ type: "paragraph", content: [{ text: "note" }] }] }, summary: null }],
  });

  assert.equal(cards[0].currentPage, 4);
  assert.equal(cards[0].vocabCount, 2);
  assert.equal(cards[0].hasNotes, true);
  assert.equal(cards[1].currentPage, 1);
  assert.equal(cards[1].vocabCount, 1);
});

test("summarizes home overview and recent unit", () => {
  const cards = buildUnitCards({
    units,
    progress: [
      { unit_id: "u1", last_page: 4, updated_at: "2026-04-29T00:00:00Z" },
      { unit_id: "u2", last_page: 8, updated_at: "2026-04-30T00:00:00Z" },
    ],
    vocabulary: [{ unit_id: "u1" }, { unit_id: "u2" }],
    notes: [],
  });

  const summary = buildHomeSummary(cards, 5);

  assert.equal(summary.studiedUnits, 2);
  assert.equal(summary.totalUnits, 2);
  assert.equal(summary.totalVocabulary, 2);
  assert.equal(summary.practiceCompleted, 5);
  assert.equal(summary.recentUnit?.id, "u2");
});
