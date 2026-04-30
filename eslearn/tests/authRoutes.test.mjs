import assert from "node:assert/strict";
import test from "node:test";

import { isProtectedPath } from "../lib/authRoutes.js";

test("protects private learning routes", () => {
  assert.equal(isProtectedPath("/textbook/unit-1/1"), true);
  assert.equal(isProtectedPath("/notes/unit-1"), true);
  assert.equal(isProtectedPath("/vocabulary"), true);
  assert.equal(isProtectedPath("/phonics/practice"), true);
});

test("keeps public routes open", () => {
  assert.equal(isProtectedPath("/"), false);
  assert.equal(isProtectedPath("/phonics"), false);
  assert.equal(isProtectedPath("/phonics/alphabet"), false);
  assert.equal(isProtectedPath("/phonics/syllables"), false);
  assert.equal(isProtectedPath("/auth/login"), false);
});
