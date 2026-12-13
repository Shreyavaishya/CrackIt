import test from "node:test";
import assert from "node:assert/strict";

import {
  DAILY_LIVE_REQUEST_LIMIT,
  evaluateLiveRequest,
} from "../lib/live-request.ts";

test("daily live request limit is ten", () => {
  assert.equal(DAILY_LIVE_REQUEST_LIMIT, 10);
});

test("first startup request is allowed", () => {
  assert.deepEqual(
    evaluateLiveRequest(undefined, "request-1"),
    {
      status: "allowed",
      count: 1,
      startupRequestIds: ["request-1"],
    }
  );
});

test("duplicate startup request is rejected", () => {
  assert.deepEqual(
    evaluateLiveRequest({
      count: 1,
      startupRequestIds: ["request-1"],
    }, "request-1"),
    { status: "duplicate" }
  );
});

test("new startup request increments usage", () => {
  assert.deepEqual(
    evaluateLiveRequest({
      count: 1,
      startupRequestIds: ["request-1"],
    }, "request-2"),
    {
      status: "allowed",
      count: 2,
      startupRequestIds: ["request-1", "request-2"],
    }
  );
});

test("tenth request is allowed", () => {
  const result = evaluateLiveRequest(
    { count: 9 },
    "request-10"
  );

  assert.equal(result.status, "allowed");
  assert.equal(result.count, 10);
});

test("eleventh request is rejected", () => {
  assert.deepEqual(
    evaluateLiveRequest({ count: 10 }, "request-11"),
    { status: "limited" }
  );
});

test("duplicate detection takes precedence over daily limit", () => {
  assert.deepEqual(
    evaluateLiveRequest({
      count: 10,
      startupRequestIds: ["request-1"],
    }, "request-1"),
    { status: "duplicate" }
  );
});

test("legacy usage documents remain compatible", () => {
  assert.deepEqual(
    evaluateLiveRequest({ count: 4 }, "request-5"),
    {
      status: "allowed",
      count: 5,
      startupRequestIds: ["request-5"],
    }
  );
});

test("invalid stored request identifiers are filtered", () => {
  assert.deepEqual(
    evaluateLiveRequest({
      count: 2,
      startupRequestIds: [null, 123, "request-1"],
    }, "request-2"),
    {
      status: "allowed",
      count: 3,
      startupRequestIds: ["request-1", "request-2"],
    }
  );
});

test("malformed request arrays are handled safely", () => {
  const result = evaluateLiveRequest({
    count: 2,
    startupRequestIds: "invalid",
  }, "request-3");

  assert.deepEqual(result.startupRequestIds, ["request-3"]);
});

test("negative usage counters are rejected", () => {
  assert.equal(
    evaluateLiveRequest({ count: -1 }, "request-1").status,
    "limited"
  );
});

test("invalid usage counters are rejected", () => {
  assert.equal(
    evaluateLiveRequest({ count: "invalid" }, "request-1").status,
    "limited"
  );
});

test("fractional usage counters are rejected", () => {
  assert.equal(
    evaluateLiveRequest({ count: 1.5 }, "request-1").status,
    "limited"
  );
});

test("usage evaluation does not mutate stored data", () => {
  const usage = {
    count: 1,
    startupRequestIds: ["request-1"],
  };

  const before = JSON.stringify(usage);

  evaluateLiveRequest(usage, "request-2");

  assert.equal(JSON.stringify(usage), before);
});
