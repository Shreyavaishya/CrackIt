export type AiFailureReason =
  | "temporary-provider-error"
  | "timeout"
  | "invalid-output"
  | "rate-limit"
  | "cancelled"
  | "permanent-provider-error"
  | "unknown";

export type AiFailure = {
  reason: AiFailureReason;
  eligibleForFallback: boolean;
  statusCode?: number;
};

export type AiAttemptEvent = {
  attempt: "primary" | "fallback";
  outcome: "success" | "failure";
  durationMs: number;
  reason?: AiFailureReason;
  statusCode?: number;
};

type AiFallbackOptions<T> = {
  primaryModel: string;
  fallbackModel?: string;

  primaryTimeoutMs: number;
  fallbackTimeoutMs: number;
  totalTimeoutMs: number;

  signal?: AbortSignal;

  generate: (
    modelId: string,
    signal: AbortSignal
  ) => Promise<T>;

  validate?: (output: T) => boolean;

  onAttempt?: (event: AiAttemptEvent) => void;
};

export class InvalidAiOutputError extends Error {
  constructor() {
    super("Generated AI output failed validation.");
    this.name = "InvalidAiOutputError";
  }
}

export function classifyAiFailure(
  error: unknown
): AiFailure {
  const visited = new Set<object>();

  let current: unknown = error;
  let invalidOutput = false;
  let timeout = false;
  let cancelled = false;
  let temporaryStatus: number | undefined;

  for (let depth = 0; depth < 6; depth++) {
    if (
      !current ||
      typeof current !== "object" ||
      visited.has(current)
    ) {
      break;
    }

    visited.add(current);

    const details =
      current as Record<string, unknown>;

    const status =
      typeof details.statusCode === "number"
        ? details.statusCode
        : typeof details.status === "number"
          ? details.status
          : undefined;

    if (status === 429) {
      return {
        reason: "rate-limit",
        eligibleForFallback: false,
        statusCode: status,
      };
    }

    if (
      status !== undefined &&
      status >= 400 &&
      status < 500 &&
      status !== 408
    ) {
      return {
        reason: "permanent-provider-error",
        eligibleForFallback: false,
        statusCode: status,
      };
    }

    if (
      status !== undefined &&
      [408, 500, 502, 503, 504].includes(status)
    ) {
      temporaryStatus = status;
    }

    if (details.name === "TimeoutError") {
      timeout = true;
    }

    if (details.name === "AbortError") {
      cancelled = true;
    }

    if (
      details.name === "InvalidAiOutputError" ||
      details.name === "AI_NoObjectGeneratedError" ||
      details.name === "AI_NoOutputGeneratedError" ||
      details.name === "AI_TypeValidationError" ||
      details.name === "AI_JSONParseError"
    ) {
      invalidOutput = true;
    }

    current = details.lastError ?? details.cause;
  }

  if (cancelled) {
    return {
      reason: "cancelled",
      eligibleForFallback: false,
    };
  }

  if (temporaryStatus !== undefined) {
    return {
      reason: "temporary-provider-error",
      eligibleForFallback: true,
      statusCode: temporaryStatus,
    };
  }

  if (timeout) {
    return {
      reason: "timeout",
      eligibleForFallback: true,
    };
  }

  if (invalidOutput) {
    return {
      reason: "invalid-output",
      eligibleForFallback: true,
    };
  }

  return {
    reason: "unknown",
    eligibleForFallback: false,
  };
}

export async function generateWithFallback<T>(
  options: AiFallbackOptions<T>
): Promise<T> {
  const primaryModel = options.primaryModel.trim();
  const fallbackModel = options.fallbackModel?.trim();

  if (!primaryModel) {
    throw new Error("Primary AI model is missing.");
  }

  const timeouts = [
    options.primaryTimeoutMs,
    options.fallbackTimeoutMs,
    options.totalTimeoutMs,
  ];

  if (
    timeouts.some(
      value =>
        !Number.isSafeInteger(value) ||
        value <= 0 ||
        value > 300_000
    )
  ) {
    throw new Error("Invalid AI timeout configuration.");
  }

  const startedAt = performance.now();

  const remainingTime = () =>
    Math.max(
      0,
      Math.floor(
        options.totalTimeoutMs -
        (performance.now() - startedAt)
      )
    );

  const notify = (event: AiAttemptEvent) => {
    try {
      options.onAttempt?.(event);
    } catch {
      // Diagnostics must not affect generation.
    }
  };

  async function runAttempt(
    modelId: string,
    attempt: "primary" | "fallback",
    timeoutMs: number
  ): Promise<T> {
    options.signal?.throwIfAborted();

    const budget = Math.min(
      timeoutMs,
      remainingTime()
    );

    if (budget <= 0) {
      throw new DOMException(
        "AI generation deadline exceeded.",
        "TimeoutError"
      );
    }

    const timeoutSignal = AbortSignal.timeout(budget);

    const signal = options.signal
      ? AbortSignal.any([
          options.signal,
          timeoutSignal,
        ])
      : timeoutSignal;

    const attemptStartedAt = performance.now();

    let onAbort: (() => void) | undefined;

    try {
      const abortPromise = new Promise<never>(
        (_, reject) => {
          onAbort = () => reject(signal.reason);

          if (signal.aborted) {
            onAbort();
          } else {
            signal.addEventListener(
              "abort",
              onAbort,
              { once: true }
            );
          }
        }
      );

      const generation = Promise.resolve().then(() => {
        signal.throwIfAborted();

        return options.generate(
          modelId,
          signal
        );
      });

      const output = await Promise.race([
        generation,
        abortPromise,
      ]);

      signal.throwIfAborted();

      if (options.validate && !options.validate(output)) {
        throw new InvalidAiOutputError();
      }

      signal.throwIfAborted();

      notify({
        attempt,
        outcome: "success",
        durationMs: Math.round(
          performance.now() - attemptStartedAt
        ),
      });

      return output;

    } catch (error) {
      const effectiveError =
        options.signal?.aborted
          ? options.signal.reason
          : timeoutSignal.aborted
            ? timeoutSignal.reason
            : error;

      const failure = classifyAiFailure(effectiveError);

      notify({
        attempt,
        outcome: "failure",
        durationMs: Math.round(
          performance.now() - attemptStartedAt
        ),
        reason: failure.reason,
        statusCode: failure.statusCode,
      });

      throw effectiveError;

    } finally {
      if (onAbort) {
        signal.removeEventListener(
          "abort",
          onAbort
        );
      }
    }
  }

  try {
    return await runAttempt(
      primaryModel,
      "primary",
      options.primaryTimeoutMs
    );

  } catch (error) {
    options.signal?.throwIfAborted();

    const failure = classifyAiFailure(error);

    if (
      !failure.eligibleForFallback ||
      !fallbackModel ||
      fallbackModel === primaryModel ||
      remainingTime() <= 0
    ) {
      throw error;
    }

    return await runAttempt(
      fallbackModel,
      "fallback",
      options.fallbackTimeoutMs
    );
  }
}
