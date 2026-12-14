"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

import {
  CHECKPOINT_INTERVAL_MS,
  getCheckpointRevision,
  saveInterviewCheckpoint,
} from "@/lib/interview-checkpoint.client";

import type { TranscriptMessage } from "@/lib/transcript";

interface CheckpointOptions {
  userId: string;
  interviewId: string;
  attemptId: string | null;
  messages: readonly TranscriptMessage[];
  elapsed: number;
  enabled: boolean;
}

export function useInterviewCheckpoint({
  userId,
  interviewId,
  attemptId,
  messages,
  elapsed,
  enabled,
}: CheckpointOptions) {
  const latestRef = useRef<CheckpointOptions>({
    userId,
    interviewId,
    attemptId,
    messages,
    elapsed,
    enabled,
  });

  const lastSavedRef = useRef("");

  useLayoutEffect(() => {
    latestRef.current = {
      userId,
      interviewId,
      attemptId,
      messages,
      elapsed,
      enabled,
    };
  }, [
    userId,
    interviewId,
    attemptId,
    messages,
    elapsed,
    enabled,
  ]);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const revision = getCheckpointRevision();

    const persist = () => {
      if (revision !== getCheckpointRevision()) {
        return;
      }

      const current = latestRef.current;

      if (
        !current.enabled ||
        !current.attemptId ||
        current.messages.length === 0
      ) {
        return;
      }

      const checkpoint = {
        attemptId: current.attemptId,
        transcript: current.messages.map((message) => ({
          role: message.role,
          content: message.content,
        })),
        durationSeconds: Math.max(
          0,
          Math.min(3600, Math.floor(current.elapsed))
        ),
      };

      const signature = JSON.stringify([
        current.userId,
        current.interviewId,
        checkpoint,
      ]);

      if (signature === lastSavedRef.current) {
        return;
      }

      const saved = saveInterviewCheckpoint(
        current.userId,
        current.interviewId,
        checkpoint
      );

      if (saved) {
        lastSavedRef.current = signature;
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        persist();
      }
    };

    persist();

    const timer = window.setInterval(
      persist,
      CHECKPOINT_INTERVAL_MS
    );

    window.addEventListener("pagehide", persist);

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {
      const current = latestRef.current;

      if (
        current.userId === userId &&
        current.interviewId === interviewId &&
        current.attemptId === attemptId
      ) {
        persist();
      }

      window.clearInterval(timer);

      window.removeEventListener("pagehide", persist);

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, [enabled, userId, interviewId, attemptId]);
}
