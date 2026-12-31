// Run with: node --test
import assert from "node:assert/strict";
import { test } from "node:test";
import { hintFor } from "./hint.ts";

test("hints", () => {
  const near = { size: 0.5 };
  const fine = { size: 0.2 };
  assert.equal(hintFor(2, [fine]), "Show both hands");
  assert.equal(hintFor(1, []), "Show your hand");
  assert.equal(hintFor(1, [near]), "Move back a little");
  assert.equal(hintFor(2, [fine, fine]), null);
});
