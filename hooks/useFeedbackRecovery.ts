"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";



import type {
  FeedbackAttemptStatus,
} from "@/lib/feedback-recovery";

import { useNetworkStatus } from "@/hooks/useNetworkStatus";

type RecoveryStatus =
  | FeedbackAttemptStatus
  | "idle"
  | "checking"
  | "error"
  | "paused";

type RecoveryState = {
  status: RecoveryStatus;
  feedbackId: string | null;
  error: string | null;
};

const INITIAL_STATE: RecoveryState = {
  status: "idle",
  feedbackId: null,
  error: null,
};

const INITIAL_DELAY_MS = 3000;
const MAX_DELAY_MS = 15000;
const MAX_POLLING_MS = 240000;

export function useFeedbackRecovery(
  interviewId: string,
  attemptId: string | null,
  enabled = true
) {
  const isOnline = useNetworkStatus();

  const [state, setState] =
    useState<RecoveryState>(INITIAL_STATE);

  const [revision, setRevision] = useState(0);

  const generationRef = useRef(0);

  const requestKey = JSON.stringify([
    interviewId,
    attemptId,
    enabled,
    isOnline,
    revision,
  ]);

  const [resolvedKey, setResolvedKey] =
    useState<string | null>(null);

  const refresh = useCallback(() => {
    setRevision((previous) => previous + 1);
  }, []);

  useEffect(() => {
    const generation = ++generationRef.current;

    let cancelled = false;
    const controller = new AbortController();

    let timer: ReturnType<typeof setTimeout> | null =
      null;

    let delay = INITIAL_DELAY_MS;

    const startedAt = Date.now();

    const isCurrent = () =>
      !cancelled &&
      generationRef.current === generation;

    const update = (next: RecoveryState) => {
      if (isCurrent()) {
        setResolvedKey(requestKey);
        setState(next);
      }
    };

    const schedule = () => {
      if (!isCurrent()) {
        return;
      }

      if (Date.now() - startedAt >= MAX_POLLING_MS) {
        update({
          status: "paused",
          feedbackId: null,
          error:
            "Feedback is taking longer than expected. Check its status again shortly.",
        });

        return;
      }

      timer = setTimeout(() => {
        void checkStatus();
      }, delay);

      delay = Math.min(
        Math.round(delay * 1.5),
        MAX_DELAY_MS
      );
    };

    async function checkStatus() {
      if (!isCurrent() || !attemptId) {
        return;
      }

      try {
        const query = new URLSearchParams({
          interviewId,
          attemptId,
        });

        const response = await fetch(
          `/api/feedback/status?${query.toString()}`,
          {
            method: "GET",
            cache: "no-store",
            credentials: "same-origin",
            signal: AbortSignal.any([
              controller.signal,
              AbortSignal.timeout(15000),
            ]),
          }
        );

        const result = (await response.json()) as
          | {
              success: true;
              status: FeedbackAttemptStatus;
              feedbackId?: string;
            }
          | {
              success: false;
              error: string;
            };

        if (!response.ok && result.success) {
          throw new Error("Status request failed.");
        }

        if (!isCurrent()) {
          return;
        }

        if (!result.success) {
          update({
            status: "error",
            feedbackId: null,
            error: result.error,
          });

          return;
        }

        update({
          status: result.status,
          feedbackId: result.feedbackId ?? null,
          error: null,
        });

        if (result.status === "processing") {
          schedule();
        }
      } catch {
        update({
          status: "error",
          feedbackId: null,
          error:
            "Unable to check feedback status. Please try again.",
        });
      }
    }

    if (!enabled || !attemptId) {
      timer = setTimeout(() => {
        update(INITIAL_STATE);
      }, 0);
    } else if (!isOnline) {
      timer = setTimeout(() => {
        update({
          status: "paused",
          feedbackId: null,
          error:
            "You are offline. Status checks will resume when your connection returns.",
        });
      }, 0);
    } else {
      timer = setTimeout(() => {
        update({
          status: "checking",
          feedbackId: null,
          error: null,
        });

        void checkStatus();
      }, 0);
    }

    return () => {
      cancelled = true;
      controller.abort();

      if (timer !== null) {
        clearTimeout(timer);
      }
    };
  }, [
    interviewId,
    attemptId,
    enabled,
    isOnline,
    revision,
    requestKey,
  ]);

  const visibleState: RecoveryState =
    !enabled || !attemptId
      ? INITIAL_STATE
      : resolvedKey === requestKey
        ? state
        : {
            status: isOnline ? "checking" : "paused",
            feedbackId: null,
            error: isOnline
              ? null
              : "You are offline. Reconnect to continue.",
          };

  return {
    ...visibleState,
    refresh,
    isOnline,
    isChecking:
      visibleState.status === "checking" ||
      visibleState.status === "processing",
    canRetry:
      visibleState.status === "retryable",
    isCompleted:
      visibleState.status === "completed" &&
      Boolean(visibleState.feedbackId),
  };
}
