import test from "node:test";
import assert from "node:assert/strict";

import {
  MAX_INTERVIEW_SECONDS,
  getElapsedSeconds,
} from "../lib/interview-time.ts";

test("maximum interview duration is one hour", () => {
  assert.equal(MAX_INTERVIEW_SECONDS, 3600);
});

test("calculates elapsed seconds", () => {
  assert.equal(getElapsedSeconds(1000, 61000), 60);
});

test("rounds down fractional seconds", () => {
  assert.equal(getElapsedSeconds(1000, 2999), 1);
});

test("returns zero before the interview starts", () => {
  assert.equal(getElapsedSeconds(0, 10000), 0);
});

test("rejects negative start timestamps", () => {
  assert.equal(getElapsedSeconds(-1000, 10000), 0);
});

test("handles backwards clock changes", () => {
  assert.equal(getElapsedSeconds(10000, 5000), 0);
});

test("accepts the exact duration limit", () => {
  assert.equal(getElapsedSeconds(1000, 3601000), 3600);
});

test("caps excessive elapsed time after suspension", () => {
  assert.equal(getElapsedSeconds(1000, 7201000), 3600);
});

test("handles invalid start timestamps", () => {
  assert.equal(getElapsedSeconds(NaN, 10000), 0);
});

test("handles invalid current timestamps", () => {
  assert.equal(getElapsedSeconds(1000, NaN), 0);
});

test("handles infinite timestamps", () => {
  assert.equal(getElapsedSeconds(1000, Infinity), 0);
});
