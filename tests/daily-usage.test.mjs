import test from "node:test";
import assert from "node:assert/strict";

import { readUsageCount } from "../lib/daily-usage.ts";

test("missing usage defaults to zero", () => {
  assert.equal(readUsageCount(undefined), 0);
});

test("accepts zero usage", () => {
  assert.equal(readUsageCount(0), 0);
});

test("accepts positive integer usage", () => {
  assert.equal(readUsageCount(5), 5);
});

test("preserves the daily limit boundary", () => {
  assert.equal(readUsageCount(10), 10);
});

test("rejects negative usage", () => {
  assert.equal(readUsageCount(-1), null);
});

test("rejects fractional usage", () => {
  assert.equal(readUsageCount(1.5), null);
});

test("rejects numeric strings", () => {
  assert.equal(readUsageCount("5"), null);
});

test("rejects boolean usage", () => {
  assert.equal(readUsageCount(true), null);
  assert.equal(readUsageCount(false), null);
});

test("rejects null usage", () => {
  assert.equal(readUsageCount(null), null);
});

test("rejects non-finite usage", () => {
  assert.equal(readUsageCount(NaN), null);
  assert.equal(readUsageCount(Infinity), null);
});

test("rejects unsafe integers", () => {
  assert.equal(
    readUsageCount(Number.MAX_SAFE_INTEGER + 1),
    null
  );
});

test("rejects objects and arrays", () => {
  assert.equal(readUsageCount({}), null);
  assert.equal(readUsageCount([]), null);
});
