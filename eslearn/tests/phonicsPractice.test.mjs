import assert from "node:assert/strict";
import test from "node:test";

import {
  buildListenIdentifySession,
  calculatePracticeSummary,
  nextReadSpeakPool,
} from "../lib/phonicsPractice.js";

const letters = [
  { id: 1, letter: "A", name: "a", audio_path: "/a.mp3", sort_order: 1 },
  { id: 2, letter: "B", name: "be", audio_path: "/b.mp3", sort_order: 2 },
  { id: 3, letter: "C", name: "ce", audio_path: "/c.mp3", sort_order: 3 },
  { id: 4, letter: "D", name: "de", audio_path: "/d.mp3", sort_order: 4 },
  { id: 5, letter: "E", name: "e", audio_path: "/e.mp3", sort_order: 5 },
];

test("builds a 10 question listen-identify session with four options", () => {
  const session = buildListenIdentifySession(letters, 10);

  assert.equal(session.length, 10);
  assert.ok(session.every((question) => question.options.length === 4));
  assert.ok(
    session.every((question) =>
      question.options.some((option) => option.id === question.answer.id),
    ),
  );
});

test("calculates score and incorrect review", () => {
  const summary = calculatePracticeSummary([
    { questionId: 1, answer: "A", selected: "A" },
    { questionId: 2, answer: "B", selected: "C" },
  ]);

  assert.equal(summary.score, 1);
  assert.equal(summary.total, 2);
  assert.deepEqual(summary.incorrect, [
    { questionId: 2, answer: "B", selected: "C" },
  ]);
});

test("lowers read-speak weight for remembered letters", () => {
  const pool = nextReadSpeakPool(letters, { A: 2, B: 0 });
  const aCount = pool.filter((letter) => letter.letter === "A").length;
  const bCount = pool.filter((letter) => letter.letter === "B").length;

  assert.ok(aCount < bCount);
});
