import test from "node:test";
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";

import {
  classifyAiFailure,
  generateWithFallback,
  InvalidAiOutputError,
} from "../lib/ai-fallback.ts";

function providerError(statusCode) {
  return Object.assign(
    new Error("Simulated provider failure"),
    {
      name: "AI_APICallError",
      statusCode,
    }
  );
}

function createHarness(generate, overrides = {}) {
  const calls = [];
  const events = [];

  const options = {
    primaryModel: "primary-model",
    fallbackModel: "fallback-model",

    primaryTimeoutMs: 1000,
    fallbackTimeoutMs: 1000,
    totalTimeoutMs: 2500,

    generate: async (model, signal) => {
      calls.push(model);
      return generate(model, signal);
    },

    onAttempt: event => events.push(event),

    ...overrides,
  };

  return {
    calls,
    events,
    run: () => generateWithFallback(options),
  };
}

test("primary success does not call fallback", async () => {
  const h = createHarness(async () => ({
    questions: ["Question one"],
  }));

  const result = await h.run();

  assert.deepEqual(result, {
    questions: ["Question one"],
  });

  assert.deepEqual(h.calls, ["primary-model"]);
  assert.equal(h.events.length, 1);
  assert.equal(h.events[0].outcome, "success");
});

for (const status of [408, 500, 502, 503, 504]) {
  test(`HTTP ${status} triggers one fallback`, async () => {
    const h = createHarness(async model => {
      if (model === "primary-model") {
        throw providerError(status);
      }

      return "recovered";
    });

    assert.equal(await h.run(), "recovered");

    assert.deepEqual(h.calls, [
      "primary-model",
      "fallback-model",
    ]);

    assert.equal(h.events[0].outcome, "failure");
    assert.equal(h.events[0].statusCode, status);
    assert.equal(h.events[1].outcome, "success");
  });
}

for (const status of [400, 401, 403, 404, 429]) {
  test(`HTTP ${status} does not trigger fallback`, async () => {
    const error = providerError(status);

    const h = createHarness(async () => {
      throw error;
    });

    await assert.rejects(
      h.run(),
      value => value === error
    );

    assert.deepEqual(h.calls, ["primary-model"]);
  });
}

test("nested provider failure is recognized", () => {
  const error = new Error("Wrapped error", {
    cause: providerError(503),
  });

  assert.deepEqual(classifyAiFailure(error), {
    reason: "temporary-provider-error",
    eligibleForFallback: true,
    statusCode: 503,
  });
});

test("SDK retry wrapper is recognized", () => {
  const error = Object.assign(
    new Error("Retry wrapper"),
    {
      name: "AI_RetryError",
      lastError: providerError(503),
    }
  );

  assert.equal(
    classifyAiFailure(error).eligibleForFallback,
    true
  );
});

test("nested rate limit prevents fallback", () => {
  const error = Object.assign(
    new Error("Wrapped rate limit"),
    {
      name: "AI_RetryError",
      lastError: providerError(429),
    }
  );

  assert.equal(
    classifyAiFailure(error).reason,
    "rate-limit"
  );

  assert.equal(
    classifyAiFailure(error).eligibleForFallback,
    false
  );
});

test("unknown application errors do not retry", async () => {
  const h = createHarness(async () => {
    throw new TypeError("Application failure");
  });

  await assert.rejects(h.run(), TypeError);

  assert.deepEqual(h.calls, ["primary-model"]);
});

test("cyclic error causes are handled safely", () => {
  const error = new Error("Cyclic error");
  error.cause = error;

  assert.equal(
    classifyAiFailure(error).eligibleForFallback,
    false
  );
});

test("invalid output error triggers fallback", async () => {
  const h = createHarness(async model => {
    if (model === "primary-model") {
      throw new InvalidAiOutputError();
    }

    return "valid";
  });

  assert.equal(await h.run(), "valid");
  assert.equal(h.calls.length, 2);
  assert.equal(h.events[0].reason, "invalid-output");
});

for (const name of [
  "AI_NoObjectGeneratedError",
  "AI_NoOutputGeneratedError",
  "AI_TypeValidationError",
  "AI_JSONParseError",
]) {
  test(`${name} is eligible for fallback`, () => {
    const error = Object.assign(
      new Error("Invalid structured output"),
      { name }
    );

    assert.equal(
      classifyAiFailure(error).reason,
      "invalid-output"
    );

    assert.equal(
      classifyAiFailure(error).eligibleForFallback,
      true
    );
  });
}

test("duplicate interview questions trigger fallback", async () => {
  const h = createHarness(
    async model => ({
      questions:
        model === "primary-model"
          ? ["Question one", " question ONE "]
          : ["Question one", "Question two"],
    }),
    {
      validate: output =>
        output.questions.length === 2 &&
        new Set(
          output.questions.map(
            q => q.trim().toLowerCase()
          )
        ).size === 2,
    }
  );

  const result = await h.run();

  assert.deepEqual(result.questions, [
    "Question one",
    "Question two",
  ]);

  assert.equal(h.calls.length, 2);
});

test("duplicate feedback categories trigger fallback", async () => {
  const categories = [
    "Communication Skills",
    "Technical Knowledge",
    "Problem Solving",
    "Answer Relevance",
    "Confidence and Clarity",
  ];

  const h = createHarness(
    async model => ({
      categoryScores:
        model === "primary-model"
          ? categories.map(() => ({
              name: categories[0],
              score: 80,
            }))
          : categories.map(name => ({
              name,
              score: 80,
            })),
    }),
    {
      validate: output =>
        output.categoryScores.length === 5 &&
        new Set(
          output.categoryScores.map(c => c.name)
        ).size === 5,
    }
  );

  const result = await h.run();

  assert.equal(
    new Set(
      result.categoryScores.map(c => c.name)
    ).size,
    5
  );

  assert.equal(h.calls.length, 2);
});

test("both invalid outputs stop after two attempts", async () => {
  const h = createHarness(
    async () => ({ valid: false }),
    {
      validate: output => output.valid,
    }
  );

  await assert.rejects(
    h.run(),
    InvalidAiOutputError
  );

  assert.equal(h.calls.length, 2);
});

test("missing fallback preserves primary failure", async () => {
  const error = providerError(503);

  const h = createHarness(
    async () => {
      throw error;
    },
    {
      fallbackModel: undefined,
    }
  );

  await assert.rejects(
    h.run(),
    value => value === error
  );

  assert.deepEqual(h.calls, ["primary-model"]);
});

test("identical fallback model is not called", async () => {
  const h = createHarness(
    async () => {
      throw providerError(503);
    },
    {
      fallbackModel: " primary-model ",
    }
  );

  await assert.rejects(h.run());

  assert.deepEqual(h.calls, ["primary-model"]);
});

test("both provider failures stop after two attempts", async () => {
  const finalError = providerError(504);

  const h = createHarness(async model => {
    if (model === "primary-model") {
      throw providerError(503);
    }

    throw finalError;
  });

  await assert.rejects(
    h.run(),
    value => value === finalError
  );

  assert.deepEqual(h.calls, [
    "primary-model",
    "fallback-model",
  ]);
});

test("primary timeout triggers fallback", async () => {
  let primarySignal;

  const h = createHarness(
    async (model, signal) => {
      if (model === "primary-model") {
        primarySignal = signal;

        await delay(500, undefined, { signal });

        return "late";
      }

      return "recovered";
    },
    {
      primaryTimeoutMs: 30,
    }
  );

  assert.equal(await h.run(), "recovered");

  assert.equal(primarySignal.aborted, true);
  assert.equal(h.events[0].reason, "timeout");
  assert.equal(h.calls.length, 2);
});

test("explicit cancellation prevents fallback", async () => {
  const controller = new AbortController();

  const h = createHarness(
    async () => {
      controller.abort();

      return "ignored";
    },
    {
      signal: controller.signal,
    }
  );

  await assert.rejects(
    h.run(),
    { name: "AbortError" }
  );

  assert.deepEqual(h.calls, ["primary-model"]);
});

test("already cancelled requests call no model", async () => {
  const controller = new AbortController();
  controller.abort();

  const h = createHarness(
    async () => "unexpected",
    {
      signal: controller.signal,
    }
  );

  await assert.rejects(
    h.run(),
    { name: "AbortError" }
  );

  assert.equal(h.calls.length, 0);
});

test("provider AbortError does not trigger fallback", async () => {
  const h = createHarness(async () => {
    throw new DOMException(
      "Cancelled",
      "AbortError"
    );
  });

  await assert.rejects(
    h.run(),
    { name: "AbortError" }
  );

  assert.equal(h.calls.length, 1);
});

test("overall deadline limits the fallback attempt", async () => {
  const h = createHarness(
    async (model, signal) => {
      if (model === "primary-model") {
        throw providerError(503);
      }

      await delay(500, undefined, { signal });

      return "unexpected";
    },
    {
      primaryTimeoutMs: 1000,
      fallbackTimeoutMs: 1000,
      totalTimeoutMs: 60,
    }
  );

  await assert.rejects(
    h.run(),
    { name: "TimeoutError" }
  );

  assert.equal(h.calls.length, 2);
  assert.equal(h.events[1].reason, "timeout");
});

test("late primary result cannot replace fallback result", async () => {
  let resolvePrimary;

  const primary = new Promise(resolve => {
    resolvePrimary = resolve;
  });

  const keepAlive = setInterval(() => {}, 100);

  try {
    const h = createHarness(
      async model => {
        if (model === "primary-model") {
          return primary;
        }

        return "fallback result";
      },
      {
        primaryTimeoutMs: 30,
      }
    );

    const result = await h.run();

    resolvePrimary("late primary result");

    await delay(10);

    assert.equal(result, "fallback result");
    assert.equal(h.events.length, 2);
    assert.equal(h.calls.length, 2);
  } finally {
    resolvePrimary("cleanup");
    clearInterval(keepAlive);
  }
});

test("late primary rejection is safely handled", async () => {
  let rejectPrimary;

  const primary = new Promise((_, reject) => {
    rejectPrimary = reject;
  });

  const keepAlive = setInterval(() => {}, 100);

  try {
    const h = createHarness(
      async model => {
        if (model === "primary-model") {
          return primary;
        }

        return "recovered";
      },
      {
        primaryTimeoutMs: 30,
      }
    );

    assert.equal(await h.run(), "recovered");

    rejectPrimary(new Error("Late provider failure"));

    await delay(10);

    assert.equal(h.calls.length, 2);
    assert.equal(h.events.length, 2);
  } finally {
    clearInterval(keepAlive);
  }
});

test("diagnostic callback failure cannot break generation", async () => {
  const h = createHarness(
    async () => "success",
    {
      onAttempt: () => {
        throw new Error("Logging failed");
      },
    }
  );

  assert.equal(await h.run(), "success");
  assert.equal(h.calls.length, 1);
});

test("diagnostics exclude raw provider error messages", async () => {
  const h = createHarness(async model => {
    if (model === "primary-model") {
      throw Object.assign(
        new Error("PRIVATE_TEST_CONTENT"),
        { statusCode: 503 }
      );
    }

    return "success";
  });

  await h.run();

  assert.equal(
    JSON.stringify(h.events).includes(
      "PRIVATE_TEST_CONTENT"
    ),
    false
  );
});

test("missing primary model fails before generation", async () => {
  const h = createHarness(
    async () => "unexpected",
    {
      primaryModel: " ",
    }
  );

  await assert.rejects(
    h.run(),
    /Primary AI model is missing/
  );

  assert.equal(h.calls.length, 0);
});

for (const timeout of [0, -1, NaN, Infinity, 1.5, 300001]) {
  test(`invalid timeout ${timeout} is rejected`, async () => {
    const h = createHarness(
      async () => "unexpected",
      {
        primaryTimeoutMs: timeout,
      }
    );

    await assert.rejects(
      h.run(),
      /Invalid AI timeout configuration/
    );

    assert.equal(h.calls.length, 0);
  });
}
