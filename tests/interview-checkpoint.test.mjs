import test from "node:test";
import assert from "node:assert/strict";

import {
  CHECKPOINT_TTL_MS,
  CHECKPOINT_INTERVAL_MS,
  isValidCheckpoint,
  getCheckpointRevision,
  invalidateCheckpointWriters,
} from "../lib/interview-checkpoint.client.ts";

test("checkpoint lifetime is two hours", () => {
  assert.equal(CHECKPOINT_TTL_MS, 7200000);
});

test("checkpoint interval is three seconds", () => {
  assert.equal(CHECKPOINT_INTERVAL_MS, 3000);
});

test("rejects invalid checkpoints", () => {
  assert.equal(isValidCheckpoint(null), false);
  assert.equal(isValidCheckpoint({}), false);
});

test("invalidates previous checkpoint writers", () => {
  const revision = getCheckpointRevision();
  invalidateCheckpointWriters();
  assert.equal(getCheckpointRevision(), revision + 1);
});

import {
  saveInterviewCheckpoint,
  getInterviewCheckpoint,
  clearInterviewCheckpoint,
  clearAllInterviewCheckpoints,
  pruneExpiredInterviewCheckpoints,
  clearCheckpointForDeletedRecord,
} from "../lib/interview-checkpoint.client.ts";

const USER = "user-one";
const INTERVIEW = "interview-one";
const ATTEMPT = "550e8400-e29b-41d4-a716-446655440000";
const SECOND = "550e8400-e29b-41d4-a716-446655440001";
const NOW = 1800000000000;

function input(overrides = {}) {
  return {
    attemptId: ATTEMPT,
    durationSeconds: 120,
    transcript: [
      { role: "assistant", content: "Explain closures." },
      { role: "user", content: "Closures retain lexical scope." },
    ],
    ...overrides,
  };
}

function checkpoint(overrides = {}) {
  return {
    ...input(),
    updatedAt: NOW,
    ...overrides,
  };
}

function mockStorage(t, unavailable = false) {
  const values = new Map();

  const previous = Object.getOwnPropertyDescriptor(
    globalThis,
    "sessionStorage"
  );

  function check() {
    if (unavailable) throw new Error("Storage unavailable");
  }

  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: {
      get length() {
        check();
        return values.size;
      },
      key(index) {
        check();
        return [...values.keys()][index] ?? null;
      },
      setItem(key, value) {
        check();
        values.set(key, String(value));
      },
      getItem(key) {
        check();
        return values.get(key) ?? null;
      },
      removeItem(key) {
        check();
        values.delete(key);
      },
    },
  });

  t.after(() => {
    if (previous) {
      Object.defineProperty(globalThis, "sessionStorage", previous);
    } else {
      delete globalThis.sessionStorage;
    }
  });

  return values;
}

test("accepts a valid checkpoint", () => {
  assert.equal(isValidCheckpoint(checkpoint(), NOW), true);
});

test("accepts an incomplete conversation", () => {
  assert.equal(isValidCheckpoint(checkpoint({
    transcript: [{ role: "assistant", content: "Hello" }],
  }), NOW), true);
});

test("remains valid immediately before expiry", () => {
  assert.equal(isValidCheckpoint(
    checkpoint(), NOW + CHECKPOINT_TTL_MS - 1
  ), true);
});

test("expires at the exact boundary", () => {
  assert.equal(isValidCheckpoint(
    checkpoint(), NOW + CHECKPOINT_TTL_MS
  ), false);
});

test("rejects future timestamps", () => {
  assert.equal(isValidCheckpoint(
    checkpoint({ updatedAt: NOW + 1 }), NOW
  ), false);
});

test("rejects invalid timestamps", () => {
  for (const updatedAt of [NaN, Infinity, null, "invalid"]) {
    assert.equal(isValidCheckpoint(
      checkpoint({ updatedAt }), NOW
    ), false);
  }
});

test("rejects invalid attempt identifiers", () => {
  assert.equal(isValidCheckpoint(
    checkpoint({ attemptId: "invalid" }), NOW
  ), false);
});

test("rejects invalid durations", () => {
  for (const durationSeconds of [-1, 3601, 1.5, NaN, "120"]) {
    assert.equal(isValidCheckpoint(
      checkpoint({ durationSeconds }), NOW
    ), false);
  }
});

test("accepts duration boundaries", () => {
  for (const durationSeconds of [0, 3600]) {
    assert.equal(isValidCheckpoint(
      checkpoint({ durationSeconds }), NOW
    ), true);
  }
});

test("rejects empty transcripts", () => {
  assert.equal(isValidCheckpoint(
    checkpoint({ transcript: [] }), NOW
  ), false);
});

test("rejects invalid speaker roles", () => {
  assert.equal(isValidCheckpoint(checkpoint({
    transcript: [{ role: "system", content: "Invalid" }],
  }), NOW), false);
});

test("rejects non-string message content", () => {
  assert.equal(isValidCheckpoint(checkpoint({
    transcript: [{ role: "user", content: 123 }],
  }), NOW), false);
});

test("rejects excessive message counts", () => {
  assert.equal(isValidCheckpoint(checkpoint({
    transcript: Array.from({ length: 301 }, () => ({
      role: "user", content: "Answer",
    })),
  }), NOW), false);
});

test("rejects oversized individual messages", () => {
  assert.equal(isValidCheckpoint(checkpoint({
    transcript: [{ role: "user", content: "a".repeat(30001) }],
  }), NOW), false);
});

test("rejects oversized UTF-8 transcripts", () => {
  assert.equal(isValidCheckpoint(checkpoint({
    transcript: Array.from({ length: 3 }, () => ({
      role: "user", content: "\u20ac".repeat(20000),
    })),
  }), NOW), false);
});

test("saves and retrieves the original conversation", (t) => {
  mockStorage(t);
  const original = input();

  assert.equal(
    saveInterviewCheckpoint(USER, INTERVIEW, original), true
  );

  const result = getInterviewCheckpoint(USER, INTERVIEW);

  assert.ok(result);
  assert.equal(result.attemptId, original.attemptId);
  assert.equal(result.durationSeconds, original.durationSeconds);
  assert.deepEqual(result.transcript, original.transcript);
});

test("returns null for missing checkpoints", (t) => {
  mockStorage(t);
  assert.equal(getInterviewCheckpoint(USER, INTERVIEW), null);
});

test("isolates checkpoints between users", (t) => {
  mockStorage(t);
  saveInterviewCheckpoint(USER, INTERVIEW, input());
  assert.equal(
    getInterviewCheckpoint("user-two", INTERVIEW), null
  );
});

test("isolates checkpoints between interviews", (t) => {
  mockStorage(t);
  saveInterviewCheckpoint(USER, INTERVIEW, input());
  assert.equal(
    getInterviewCheckpoint(USER, "interview-two"), null
  );
});

test("safely encodes storage keys", (t) => {
  mockStorage(t);
  saveInterviewCheckpoint("user:one", "interview", input());

  assert.ok(getInterviewCheckpoint("user:one", "interview"));
  assert.equal(
    getInterviewCheckpoint("user", "one:interview"), null
  );
});

test("stores only permitted fields", (t) => {
  const values = mockStorage(t);

  const original = input({
    apiKey: "fake-test-key",
    audio: "fake-test-audio",
  });

  original.transcript[0].extra = "not permitted";

  saveInterviewCheckpoint(USER, INTERVIEW, original);

  const stored = JSON.parse([...values.values()][0]);

  assert.deepEqual(Object.keys(stored).sort(), [
    "attemptId", "durationSeconds", "transcript", "updatedAt",
  ].sort());

  assert.deepEqual(
    Object.keys(stored.transcript[0]).sort(),
    ["content", "role"]
  );
});

test("invalid checkpoints are not saved", (t) => {
  const values = mockStorage(t);

  assert.equal(saveInterviewCheckpoint(
    USER, INTERVIEW, input({ attemptId: "invalid" })
  ), false);

  assert.equal(values.size, 0);
});

test("removes corrupted JSON", (t) => {
  const values = mockStorage(t);

  saveInterviewCheckpoint(USER, INTERVIEW, input());

  const key = [...values.keys()][0];
  values.set(key, "{invalid");

  assert.equal(getInterviewCheckpoint(USER, INTERVIEW), null);
  assert.equal(values.has(key), false);
});

test("removes expired checkpoints", (t) => {
  const values = mockStorage(t);

  saveInterviewCheckpoint(USER, INTERVIEW, input());

  const key = [...values.keys()][0];
  const stored = JSON.parse(values.get(key));

  stored.updatedAt = Date.now() - CHECKPOINT_TTL_MS - 1000;

  values.set(key, JSON.stringify(stored));

  assert.equal(getInterviewCheckpoint(USER, INTERVIEW), null);
  assert.equal(values.has(key), false);
});

test("clears matching checkpoints", (t) => {
  mockStorage(t);

  saveInterviewCheckpoint(USER, INTERVIEW, input());
  clearInterviewCheckpoint(USER, INTERVIEW, ATTEMPT);

  assert.equal(getInterviewCheckpoint(USER, INTERVIEW), null);
});

test("stale cleanup preserves a newer stored attempt", (t) => {
  mockStorage(t);

  saveInterviewCheckpoint(USER, INTERVIEW, input());
  saveInterviewCheckpoint(
    USER, INTERVIEW, input({ attemptId: SECOND })
  );

  clearInterviewCheckpoint(USER, INTERVIEW, ATTEMPT);

  assert.equal(
    getInterviewCheckpoint(USER, INTERVIEW)?.attemptId, SECOND
  );
});

test("clears deleted interview checkpoints", (t) => {
  mockStorage(t);

  saveInterviewCheckpoint(USER, INTERVIEW, input());
  saveInterviewCheckpoint(USER, "interview-two", input());

  clearCheckpointForDeletedRecord(INTERVIEW, true);

  assert.equal(getInterviewCheckpoint(USER, INTERVIEW), null);
  assert.ok(getInterviewCheckpoint(USER, "interview-two"));
});

test("clears only the matching deleted attempt", (t) => {
  mockStorage(t);

  saveInterviewCheckpoint(USER, INTERVIEW, input());
  saveInterviewCheckpoint("user-two", INTERVIEW, input());

  clearCheckpointForDeletedRecord(`${USER}_${ATTEMPT}`, false);

  assert.equal(getInterviewCheckpoint(USER, INTERVIEW), null);
  assert.ok(getInterviewCheckpoint("user-two", INTERVIEW));
});

test("clear all preserves unrelated storage", (t) => {
  const values = mockStorage(t);

  values.set("unrelated-setting", "keep");

  saveInterviewCheckpoint(USER, INTERVIEW, input());
  saveInterviewCheckpoint("user-two", INTERVIEW, input());

  clearAllInterviewCheckpoints();

  assert.deepEqual(
    [...values.entries()], [["unrelated-setting", "keep"]]
  );
});

test("pruning removes expired and corrupted checkpoints", (t) => {
  const values = mockStorage(t);

  saveInterviewCheckpoint(USER, INTERVIEW, input());
  saveInterviewCheckpoint(USER, "expired", input());
  saveInterviewCheckpoint(USER, "corrupted", input());

  for (const [key, raw] of values) {
    if (key.endsWith(":expired")) {
      const stored = JSON.parse(raw);
      stored.updatedAt = Date.now() - CHECKPOINT_TTL_MS - 1000;
      values.set(key, JSON.stringify(stored));
    }

    if (key.endsWith(":corrupted")) {
      values.set(key, "invalid");
    }
  }

  pruneExpiredInterviewCheckpoints();

  assert.equal(values.size, 1);
  assert.ok(getInterviewCheckpoint(USER, INTERVIEW));
});

test("individual cleanup invalidates writers", (t) => {
  mockStorage(t);
  const revision = getCheckpointRevision();

  clearInterviewCheckpoint(USER, INTERVIEW, ATTEMPT);

  assert.notEqual(getCheckpointRevision(), revision);
});

test("history cleanup invalidates writers", (t) => {
  mockStorage(t);
  const revision = getCheckpointRevision();

  clearAllInterviewCheckpoints();

  assert.notEqual(getCheckpointRevision(), revision);
});

test("deleted record cleanup invalidates writers", (t) => {
  mockStorage(t);
  const revision = getCheckpointRevision();

  clearCheckpointForDeletedRecord(INTERVIEW, true);

  assert.notEqual(getCheckpointRevision(), revision);
});

test("handles storage write failures", (t) => {
  mockStorage(t, true);

  assert.equal(
    saveInterviewCheckpoint(USER, INTERVIEW, input()), false
  );
});

test("handles storage read failures", (t) => {
  mockStorage(t, true);

  assert.equal(getInterviewCheckpoint(USER, INTERVIEW), null);
});

test("handles storage cleanup failures", (t) => {
  mockStorage(t, true);

  assert.doesNotThrow(() => {
    clearInterviewCheckpoint(USER, INTERVIEW, ATTEMPT);
    clearAllInterviewCheckpoints();
    pruneExpiredInterviewCheckpoints();
    clearCheckpointForDeletedRecord(INTERVIEW, true);
  });
});

test("malformed URI keys do not interrupt deleted interview cleanup", (t) => {
  const values = mockStorage(t);

  saveInterviewCheckpoint(USER, INTERVIEW, input());

  const malformed = "crackit:interview-checkpoint:v1:%ZZ:broken";

  values.set(malformed, "{}");

  clearCheckpointForDeletedRecord(INTERVIEW, true);

  assert.equal(values.has(malformed), false);
  assert.equal(getInterviewCheckpoint(USER, INTERVIEW), null);
});

test("cleanup removes malformed checkpoint key structures", (t) => {
  const values = mockStorage(t);

  const malformed = "crackit:interview-checkpoint:v1:broken";

  values.set(malformed, "{}");

  clearCheckpointForDeletedRecord(INTERVIEW, true);

  assert.equal(values.has(malformed), false);
});

test("cleanup removes checkpoint keys with empty identifiers", (t) => {
  const values = mockStorage(t);

  const malformed = "crackit:interview-checkpoint:v1::broken";

  values.set(malformed, "{}");

  clearCheckpointForDeletedRecord(INTERVIEW, true);

  assert.equal(values.has(malformed), false);
});

test("malformed checkpoint cleanup preserves unrelated data", (t) => {
  const values = mockStorage(t);

  values.set("unrelated-setting", "keep");
  values.set("crackit:interview-checkpoint:v1:%ZZ:broken", "{}");

  saveInterviewCheckpoint(USER, "another-interview", input());

  clearCheckpointForDeletedRecord(INTERVIEW, true);

  assert.equal(values.get("unrelated-setting"), "keep");
  assert.ok(getInterviewCheckpoint(USER, "another-interview"));
});

test("stale cleanup does not invalidate newer checkpoint writers", (t) => {
  mockStorage(t);

  saveInterviewCheckpoint(
    USER,
    INTERVIEW,
    input({ attemptId: SECOND })
  );

  const revision = getCheckpointRevision();

  assert.equal(
    clearInterviewCheckpoint(USER, INTERVIEW, ATTEMPT),
    false
  );

  assert.equal(getCheckpointRevision(), revision);

  assert.equal(
    getInterviewCheckpoint(USER, INTERVIEW)?.attemptId,
    SECOND
  );
});

test("checkpoint cleanup reports successful deletion", (t) => {
  mockStorage(t);

  saveInterviewCheckpoint(USER, INTERVIEW, input());

  assert.equal(
    clearInterviewCheckpoint(USER, INTERVIEW, ATTEMPT),
    true
  );

  assert.equal(
    getInterviewCheckpoint(USER, INTERVIEW),
    null
  );
});

test("checkpoint cleanup reports unavailable storage", (t) => {
  mockStorage(t, true);

  assert.equal(
    clearInterviewCheckpoint(USER, INTERVIEW, ATTEMPT),
    false
  );
});
