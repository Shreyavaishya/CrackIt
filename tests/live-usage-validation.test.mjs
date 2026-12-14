import test from "node:test";
import assert from "node:assert/strict";

import {
  evaluateLiveRequest,
} from "../lib/live-request.ts";

const requestId = "11111111-1111-4111-8111-111111111111";

test("rejects numeric string usage counters", () => {
  assert.equal(
    evaluateLiveRequest({ count: "3" }, requestId).status,
    "limited"
  );
});

test("rejects boolean usage counters", () => {
  assert.equal(
    evaluateLiveRequest({ count: true }, requestId).status,
    "limited"
  );
});

test("rejects null usage counters", () => {
  assert.equal(
    evaluateLiveRequest({ count: null }, requestId).status,
    "limited"
  );
});

test("rejects empty string usage counters", () => {
  assert.equal(
    evaluateLiveRequest({ count: "" }, requestId).status,
    "limited"
  );
});

test("rejects array usage counters", () => {
  assert.equal(
    evaluateLiveRequest({ count: [] }, requestId).status,
    "limited"
  );
});

test("rejects object usage counters", () => {
  assert.equal(
    evaluateLiveRequest({ count: {} }, requestId).status,
    "limited"
  );
});
