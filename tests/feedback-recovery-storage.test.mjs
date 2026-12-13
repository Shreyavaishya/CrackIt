import test from "node:test";
import assert from "node:assert/strict";

import {
  savePendingFeedback,
  getPendingFeedback,
  clearPendingFeedback,
} from "../lib/feedback-recovery.client.ts";

const USER = "user-one";
const INTERVIEW = "interview-one";

const ATTEMPT =
  "550e8400-e29b-41d4-a716-446655440000";

const SECOND_ATTEMPT =
  "550e8400-e29b-41d4-a716-446655440001";

function mockStorage(t, unavailable = false) {
  const values = new Map();

  t.mock.method(
    Object,
    "getOwnPropertyDescriptor",
    Object.getOwnPropertyDescriptor
  );

  const previous = Object.getOwnPropertyDescriptor(
    globalThis,
    "sessionStorage"
  );

  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: {
      setItem(key, value) {
        if (unavailable) throw new Error("Storage unavailable");
        values.set(key, String(value));
      },
      getItem(key) {
        if (unavailable) throw new Error("Storage unavailable");
        return values.get(key) ?? null;
      },
      removeItem(key) {
        if (unavailable) throw new Error("Storage unavailable");
        values.delete(key);
      },
    },
  });

  t.after(() => {
    if (previous) {
      Object.defineProperty(
        globalThis,
        "sessionStorage",
        previous
      );
    } else {
      delete globalThis.sessionStorage;
    }
  });

  return values;
}

test("saves and retrieves a pending attempt", (t) => {
  mockStorage(t);

  assert.equal(
    savePendingFeedback(USER, INTERVIEW, ATTEMPT),
    true
  );

  assert.equal(
    getPendingFeedback(USER, INTERVIEW),
    ATTEMPT
  );
});

test("returns null when no pending attempt exists", (t) => {
  mockStorage(t);

  assert.equal(
    getPendingFeedback(USER, INTERVIEW),
    null
  );
});

test("isolates pending attempts between users", (t) => {
  mockStorage(t);

  savePendingFeedback(USER, INTERVIEW, ATTEMPT);

  assert.equal(
    getPendingFeedback("user-two", INTERVIEW),
    null
  );
});

test("isolates pending attempts between interviews", (t) => {
  mockStorage(t);

  savePendingFeedback(USER, INTERVIEW, ATTEMPT);

  assert.equal(
    getPendingFeedback(USER, "interview-two"),
    null
  );
});

test("rejects invalid attempt identifiers", (t) => {
  mockStorage(t);

  assert.equal(
    savePendingFeedback(USER, INTERVIEW, "invalid"),
    false
  );

  assert.equal(
    getPendingFeedback(USER, INTERVIEW),
    null
  );
});

test("clears the matching pending attempt", (t) => {
  mockStorage(t);

  savePendingFeedback(USER, INTERVIEW, ATTEMPT);
  clearPendingFeedback(USER, INTERVIEW, ATTEMPT);

  assert.equal(
    getPendingFeedback(USER, INTERVIEW),
    null
  );
});

test("stale cleanup cannot remove a newer attempt", (t) => {
  mockStorage(t);

  savePendingFeedback(USER, INTERVIEW, ATTEMPT);
  savePendingFeedback(USER, INTERVIEW, SECOND_ATTEMPT);

  clearPendingFeedback(USER, INTERVIEW, ATTEMPT);

  assert.equal(
    getPendingFeedback(USER, INTERVIEW),
    SECOND_ATTEMPT
  );
});

test("rejects corrupted stored identifiers", (t) => {
  const values = mockStorage(t);

  savePendingFeedback(USER, INTERVIEW, ATTEMPT);

  const key = [...values.keys()][0];
  values.set(key, "corrupted-value");

  assert.equal(
    getPendingFeedback(USER, INTERVIEW),
    null
  );
});

test("storage failures do not crash feedback submission", (t) => {
  mockStorage(t, true);

  assert.equal(
    savePendingFeedback(USER, INTERVIEW, ATTEMPT),
    false
  );
});

test("storage failures do not crash recovery lookup", (t) => {
  mockStorage(t, true);

  assert.equal(
    getPendingFeedback(USER, INTERVIEW),
    null
  );
});

test("storage failures do not crash cleanup", (t) => {
  mockStorage(t, true);

  assert.doesNotThrow(() => {
    clearPendingFeedback(USER, INTERVIEW, ATTEMPT);
  });
});

test("stores only the attempt identifier", (t) => {
  const values = mockStorage(t);

  savePendingFeedback(USER, INTERVIEW, ATTEMPT);

  assert.deepEqual([...values.values()], [ATTEMPT]);
});
