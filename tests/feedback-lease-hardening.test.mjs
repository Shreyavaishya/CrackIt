import test from "node:test";
import assert from "node:assert/strict";

import {
  isFeedbackProcessingLeaseActive,
} from "../lib/feedback-recovery.ts";

test("future timestamps cannot create active feedback leases", () => {
  const now = Date.now();

  assert.equal(
    isFeedbackProcessingLeaseActive(
      new Date(now + 60000).toISOString(),
      now
    ),
    false
  );
});

test("invalid current timestamps cannot create active leases", () => {
  const timestamp = new Date().toISOString();

  for (const now of [NaN, Infinity, -Infinity]) {
    assert.equal(
      isFeedbackProcessingLeaseActive(timestamp, now),
      false
    );
  }
});
