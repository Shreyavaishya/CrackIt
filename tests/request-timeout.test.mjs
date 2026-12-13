import test from "node:test";
import assert from "node:assert/strict";

import {
  withRequestTimeout,
  RequestTimeoutError,
} from "../lib/request-timeout.ts";

test("returns a successful request result", async () => {
  const result = await withRequestTimeout(
    Promise.resolve("completed"),
    1000
  );

  assert.equal(result, "completed");
});

test("preserves structured request results", async () => {
  const expected = {
    success: true,
    feedbackId: "feedback-one",
  };

  const result = await withRequestTimeout(
    Promise.resolve(expected),
    1000
  );

  assert.deepEqual(result, expected);
});

test("preserves the original request error", async () => {
  const error = new Error("Request failed");

  await assert.rejects(
    withRequestTimeout(Promise.reject(error), 1000),
    (received) => received === error
  );
});

test("rejects a request that never completes", async () => {
  const pending = new Promise(() => {});

  await assert.rejects(
    withRequestTimeout(pending, 20),
    RequestTimeoutError
  );
});

test("timeout errors have a recognizable name", () => {
  const error = new RequestTimeoutError();

  assert.equal(error.name, "RequestTimeoutError");
  assert.ok(error instanceof Error);
});

test("timeout errors support a custom message", () => {
  const error = new RequestTimeoutError("Custom timeout");

  assert.equal(error.message, "Custom timeout");
});

test("a client timeout does not cancel underlying work", async () => {
  let finish;

  const request = new Promise((resolve) => {
    finish = resolve;
  });

  await assert.rejects(
    withRequestTimeout(request, 20),
    RequestTimeoutError
  );

  finish("completed later");

  assert.equal(await request, "completed later");
});

test("a late rejection is handled after timeout", async () => {
  let rejectRequest;

  const request = new Promise((_, reject) => {
    rejectRequest = reject;
  });

  await assert.rejects(
    withRequestTimeout(request, 20),
    RequestTimeoutError
  );

  rejectRequest(new Error("Late failure"));

  await new Promise((resolve) => setImmediate(resolve));
});
