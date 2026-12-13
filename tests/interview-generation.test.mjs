import test from "node:test";
import assert from "node:assert/strict";

import {
  GENERATION_LEASE_MS,
  isGenerationLeaseActive,
  serializeGenerationConfig,
} from "../lib/interview-generation.ts";

const now = Date.parse("2026-12-13T10:00:00.000Z");

const config = {
  aiProcessingConsent: true,
  role: "Frontend Developer",
  level: "Junior",
  type: "Technical",
  techstack: ["React", "TypeScript"],
  duration: 15,
};

test("generation lease lasts three minutes", () => {
  assert.equal(GENERATION_LEASE_MS, 180000);
});

test("new generation claim has an active lease", () => {
  assert.equal(
    isGenerationLeaseActive(new Date(now).toISOString(), now),
    true
  );
});

test("lease remains active immediately before expiry", () => {
  const updatedAt = new Date(
    now - GENERATION_LEASE_MS + 1
  ).toISOString();

  assert.equal(isGenerationLeaseActive(updatedAt, now), true);
});

test("lease expires at the exact boundary", () => {
  const updatedAt = new Date(
    now - GENERATION_LEASE_MS
  ).toISOString();

  assert.equal(isGenerationLeaseActive(updatedAt, now), false);
});

test("expired generation claims are inactive", () => {
  const updatedAt = new Date(
    now - GENERATION_LEASE_MS - 1000
  ).toISOString();

  assert.equal(isGenerationLeaseActive(updatedAt, now), false);
});

test("invalid timestamps are rejected", () => {
  assert.equal(isGenerationLeaseActive("invalid", now), false);
});

test("missing timestamps are rejected", () => {
  assert.equal(isGenerationLeaseActive(undefined, now), false);
});

test("null timestamps are rejected", () => {
  assert.equal(isGenerationLeaseActive(null, now), false);
});

test("numeric timestamps are rejected", () => {
  assert.equal(isGenerationLeaseActive(now, now), false);
});

test("empty timestamps are rejected", () => {
  assert.equal(isGenerationLeaseActive("", now), false);
});

test("identical configurations serialize identically", () => {
  assert.equal(
    serializeGenerationConfig(config),
    serializeGenerationConfig({ ...config })
  );
});

test("property insertion order does not change serialization", () => {
  const reordered = Object.fromEntries(
    Object.entries(config).reverse()
  );

  assert.equal(
    serializeGenerationConfig(config),
    serializeGenerationConfig(reordered)
  );
});

test("missing and empty personalization fields are equivalent", () => {
  assert.equal(
    serializeGenerationConfig(config),
    serializeGenerationConfig({
      ...config,
      resumeText: "",
      jobDescription: "",
    })
  );
});

test("personalization whitespace is normalized", () => {
  assert.equal(
    serializeGenerationConfig({
      ...config,
      resumeText: "  React developer  ",
      jobDescription: "  React required  ",
    }),
    serializeGenerationConfig({
      ...config,
      resumeText: "React developer",
      jobDescription: "React required",
    })
  );
});

for (const [field, value] of Object.entries({
  role: "Backend Developer",
  level: "Senior",
  type: "Behavioral",
  duration: 30,
  techstack: ["Node.js"],
  aiProcessingConsent: false,
  resumeText: "Professional experience",
  jobDescription: "JavaScript required",
})) {
  test(`changing ${field} changes request identity`, () => {
    assert.notEqual(
      serializeGenerationConfig(config),
      serializeGenerationConfig({
        ...config,
        [field]: value,
      })
    );
  });
}

test("serialization does not mutate the configuration", () => {
  const before = JSON.stringify(config);

  serializeGenerationConfig(config);

  assert.equal(JSON.stringify(config), before);
});
