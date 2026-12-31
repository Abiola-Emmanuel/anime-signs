// Run with: node --test
import assert from "node:assert/strict";
import { test } from "node:test";
import { cameraProblem } from "./camera.ts";

test("camera errors map to the right message", () => {
  assert.equal(cameraProblem(new DOMException("", "NotAllowedError")), "blocked");
  assert.equal(cameraProblem(new DOMException("", "NotFoundError")), "no-camera");
  assert.equal(cameraProblem(new DOMException("", "InsecureContext")), "insecure");
  assert.equal(cameraProblem(new DOMException("", "NotReadableError")), "camera-failed");
  assert.equal(cameraProblem(undefined), "camera-failed");
});
