import assert from "node:assert/strict";
import test from "node:test";

import {
  canAccessAdmin,
  markerStats,
  parseTrackNumber,
} from "../lib/adminTools.js";

test("allows only admin users into admin area", () => {
  assert.equal(canAccessAdmin("u1", ["u1", "u2"]), true);
  assert.equal(canAccessAdmin("u3", ["u1", "u2"]), false);
  assert.equal(canAccessAdmin(null, ["u1"]), false);
});

test("parses track numbers from audio filenames", () => {
  assert.equal(parseTrackNumber("track-07.mp3"), "07");
  assert.equal(parseTrackNumber("Unidad 1 audio 07-08.aac"), "07-08");
  assert.equal(parseTrackNumber("intro.mp3"), null);
});

test("counts marker confirmation states", () => {
  const stats = markerStats([
    { metadata: { confirmed: true, audio_path: "a.mp3" } },
    { metadata: { confirmed: false, audio_path: "b.mp3" } },
    { metadata: { confirmed: false, audio_path: null } },
  ]);

  assert.deepEqual(stats, {
    confirmed: 1,
    pending: 1,
    missingAudio: 1,
    total: 3,
  });
});
