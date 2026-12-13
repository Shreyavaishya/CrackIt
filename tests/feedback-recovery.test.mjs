import test from "node:test";
import assert from "node:assert/strict";

import {
  FEEDBACK_PROCESSING_LEASE_MS,
  isFeedbackProcessingLeaseActive,
} from "../lib/feedback-recovery.ts";

const NOW = Date.parse("2026-12-13T12:00:00.000Z");

test("processing lease lasts three minutes", () => {
  assert.equal(FEEDBACK_PROCESSING_LEASE_MS, 180000);
});

test("a newly claimed attempt has an active lease", () => {
  assert.equal(
    isFeedbackProcessingLeaseActive(
      new Date(NOW).toISOString(),
      NOW
    ),
    true
  );
});

test("lease remains active immediately before expiry", () => {
  assert.equal(
    isFeedbackProcessingLeaseActive(
      new Date(
        NOW - FEEDBACK_PROCESSING_LEASE_MS + 1
      ).toISOString(),
      NOW
    ),
    true
  );
});

test("lease expires at the exact timeout boundary", () => {
  assert.equal(
    isFeedbackProcessingLeaseActive(
      new Date(
        NOW - FEEDBACK_PROCESSING_LEASE_MS
      ).toISOString(),
      NOW
    ),
    false
  );
});

test("an expired lease is no longer active", () => {
  assert.equal(
    isFeedbackProcessingLeaseActive(
      new Date(NOW - 300000).toISOString(),
      NOW
    ),
    false
  );
});

test("invalid timestamps do not create active leases", () => {
  assert.equal(
    isFeedbackProcessingLeaseActive("invalid", NOW),
    false
  );
});

test("missing timestamps do not create active leases", () => {
  assert.equal(
    isFeedbackProcessingLeaseActive(undefined, NOW),
    false
  );
});

test("null timestamps do not create active leases", () => {
  assert.equal(
    isFeedbackProcessingLeaseActive(null, NOW),
    false
  );
});

test("numeric timestamps are rejected", () => {
  assert.equal(
    isFeedbackProcessingLeaseActive(NOW, NOW),
    false
  );
});

test("empty timestamps are rejected", () => {
  assert.equal(
    isFeedbackProcessingLeaseActive("", NOW),
    false
  );
});
