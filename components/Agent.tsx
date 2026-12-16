
"use client";

import {
  withRequestTimeout,
  RequestTimeoutError,
} from "@/lib/request-timeout";

import { prepareTranscript, validateTranscript } from "@/lib/transcript";

import {
  AudioLines,
  Mic,
  MicOff,
  PhoneOff,
  Loader2,
  Clock3,
  MessageSquare,
  ArrowLeft,
  ClipboardCheck,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Headphones,
  ShieldCheck,
  Wifi,
  WifiOff,
} from "lucide-react";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { Button } from "@/components/ui/button";
import { useGeminiLive } from "@/hooks/useGeminiLive";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { completeInterview } from "@/lib/actions/feedback.action";
import { retrySavedFeedback } from "@/lib/actions/feedback-recovery.action";
import { findPendingFeedback } from "@/lib/actions/feedback-discovery.action";
import { useFeedbackRecovery } from "@/hooks/useFeedbackRecovery";
import { useInterviewCheckpoint } from "@/hooks/useInterviewCheckpoint";

import {
  getInterviewCheckpoint,
  getCheckpointRevision,
  invalidateCheckpointWriters,
  saveInterviewCheckpoint,
  clearInterviewCheckpoint,
  pruneExpiredInterviewCheckpoints,
  type InterviewCheckpoint,
} from "@/lib/interview-checkpoint.client";
import {
  savePendingFeedback,
  getPendingFeedback,
  clearPendingFeedback,
} from "@/lib/feedback-recovery.client";
import type { FeedbackRequest } from "@/lib/schemas/feedback";

type FeedbackStatus =
  | "idle"
  | "generating"
  | "completed"
  | "error";

const waveHeights = [
  12, 20, 32, 22, 42, 58, 35, 24,
  46, 64, 40, 26, 52, 34, 18, 40,
  56, 30, 18, 10,
];

function formatTime(seconds: number) {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(safeSeconds / 60);
  const remainder = safeSeconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(
    remainder
  ).padStart(2, "0")}`;
}

function Waveform({ speaking }: { speaking: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="flex h-20 w-full max-w-64 items-center justify-center gap-1.5"
    >
      {waveHeights.map((height, index) => (
        <span
          key={index}
          className={[
            "w-1.5 rounded-full transition-all duration-300",
            speaking
              ? "bg-primary motion-safe:animate-pulse"
              : "bg-primary/25",
          ].join(" ")}
          style={{
            height: speaking ? height : Math.max(5, height / 6),
            animationDelay: `${index * 65}ms`,
            animationDuration: `${600 + (index % 5) * 100}ms`,
          }}
        />
      ))}
    </div>
  );
}

export default function Agent({
  interviewId,
  userId,
  userName,
  initialDuration = 15,
  recoveryAttemptId = null,
  freshPractice = false,
}: {
  interviewId: string;
  userId: string;
  userName: string;
  initialDuration?: number;
  recoveryAttemptId?: string | null;
  freshPractice?: boolean;
}) {
  const router = useRouter();
  const isOnline = useNetworkStatus();

  const {
    status,
    error,
    muted,
    speaking,
    elapsed,
    duration,
    messages,
    start,
    stop,
    cancelConnection,
    isSessionRunning,
    toggleMute,
  } = useGeminiLive(interviewId, initialDuration);

  const [feedbackStatus, setFeedbackStatus] =
    useState<FeedbackStatus>("idle");

  const [voiceConsent, setVoiceConsent] = useState(false);

  const [feedbackError, setFeedbackError] = useState("");
  const [feedbackId, setFeedbackId] = useState("");

  const [pendingAttemptId, setPendingAttemptId] =
    useState<string | null>(null);

  const [recoveryReady, setRecoveryReady] =
    useState(false);

  const [discoveryError, setDiscoveryError] = useState("");
  const [discoveryRevision, setDiscoveryRevision] = useState(0);

  const [recoveredCheckpoint, setRecoveredCheckpoint] =
    useState<InterviewCheckpoint | null>(null);

  const recovery = useFeedbackRecovery(
    interviewId,
    pendingAttemptId,
    recoveryReady && feedbackStatus !== "generating"
  );

  const refreshRecovery = recovery.refresh;

  const reconciledAttemptsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;

    const initializeRecovery = async () => {
      setDiscoveryError("");
      setRecoveryReady(false);
      setPendingAttemptId(null);
      setRecoveredCheckpoint(null);

      pruneExpiredInterviewCheckpoints();

      const pendingId = getPendingFeedback(
        userId,
        interviewId
      );

      const checkpoint = getInterviewCheckpoint(
        userId,
        interviewId
      );

      if (recoveryAttemptId) {
        setRecoveredCheckpoint(null);

        setPendingAttemptId(recoveryAttemptId);
        setRecoveryReady(true);
        return;
      }

      // Resolve any local conversation before starting fresh.
      // Server-saved attempts remain accessible through history.
      if (freshPractice) {
        if (checkpoint) {
          setRecoveredCheckpoint(checkpoint);
          setPendingAttemptId(checkpoint.attemptId);
        }

        setRecoveryReady(true);
        return;
      }

      const matchingCheckpoint =
        checkpoint &&
        (!pendingId || checkpoint.attemptId === pendingId)
          ? checkpoint
          : null;


      setRecoveredCheckpoint(matchingCheckpoint);

      const localAttemptId =
        pendingId ?? matchingCheckpoint?.attemptId ?? null;

      if (localAttemptId) {
        setPendingAttemptId(localAttemptId);
        setRecoveryReady(true);
        return;
      }

      try {
        const result = await withRequestTimeout(
          findPendingFeedback(interviewId),
          15_000
        );

        if (cancelled) {
          return;
        }

        if (!result.success) {
          setDiscoveryError(result.error);
          return;
        }

        const discoveredAttemptId =
          result.attempt?.attemptId ?? null;

        setPendingAttemptId(discoveredAttemptId);

        if (discoveredAttemptId) {
          savePendingFeedback(
            userId,
            interviewId,
            discoveredAttemptId
          );
        }
      } catch {
        if (!cancelled) {
          setDiscoveryError(
            "Unable to check for saved interview attempts."
          );
        }
      } finally {
        if (!cancelled) {
          setRecoveryReady(true);
        }
      }
    };

    const timer = window.setTimeout(() => {
      void initializeRecovery();
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    userId,
    interviewId,
    discoveryRevision,
    recoveryAttemptId,
    freshPractice,
  ]);

  const attemptIdRef = useRef<string | null>(null);
  const submittingRef = useRef(false);
  const submittedRef = useRef(false);
  const startingRef = useRef(false);

  const mountedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  const requestRef = useRef<FeedbackRequest | null>(null);

  const transcriptRef = useRef<HTMLDivElement>(null);

  const [checkpointAttemptId, setCheckpointAttemptId] =
    useState<string | null>(null);

  const checkpointRevisionRef = useRef<number | null>(null);

  const active = status === "active";
  const connecting = status === "connecting";
  const finalizing = status === "finalizing";
  const ended = status === "ended";
  const generating = feedbackStatus === "generating";

  useInterviewCheckpoint({
    userId,
    interviewId,
    attemptId: checkpointAttemptId,
    messages,
    elapsed,
    enabled:
      voiceConsent &&
      recoveryReady &&
      checkpointAttemptId !== null &&
      !pendingAttemptId &&
      feedbackStatus === "idle" &&
      (active || finalizing || ended || status === "error"),
  });

  const transcriptValidation = validateTranscript(messages);
  const canGenerate = transcriptValidation.valid;

  // Reconcile browser pointers only after a confirmed server status.
  useEffect(() => {
    if (
      !recoveryReady ||
      !pendingAttemptId ||
      feedbackStatus === "generating"
    ) {
      return;
    }

    const confirmedStatus = recovery.status;

    if (
      confirmedStatus !== "completed" &&
      confirmedStatus !== "deleted" &&
      confirmedStatus !== "not-found"
    ) {
      return;
    }

    const timer = setTimeout(() => {
      const attemptId = pendingAttemptId;

      if (
        confirmedStatus === "completed" ||
        confirmedStatus === "deleted"
      ) {
        clearPendingFeedback(
          userId,
          interviewId,
          attemptId
        );

        clearInterviewCheckpoint(
          userId,
          interviewId,
          attemptId
        );

        setRecoveredCheckpoint((previous) =>
          previous?.attemptId === attemptId
            ? null
            : previous
        );
      }

      // Preserve explicit recovery and completed-report screens.
      if (
        recoveryAttemptId ||
        confirmedStatus === "completed"
      ) {
        return;
      }

      // Do not interrupt an attempt created in this session.
      if (attemptIdRef.current !== null) {
        return;
      }

      if (confirmedStatus === "not-found") {
        const checkpoint = getInterviewCheckpoint(
          userId,
          interviewId
        );

        // Preserve local conversations, even incomplete ones.
        if (
          checkpoint?.attemptId === attemptId ||
          recoveredCheckpoint?.attemptId === attemptId
        ) {
          return;
        }

        clearPendingFeedback(
          userId,
          interviewId,
          attemptId
        );

        // Avoid repeatedly rediscovering an ID if storage
        // cleanup failed.
        if (
          getPendingFeedback(userId, interviewId) ===
          attemptId
        ) {
          return;
        }
      }

      if (
        getPendingFeedback(userId, interviewId) ===
        attemptId
      ) {
        return;
      }

      if (reconciledAttemptsRef.current.has(attemptId)) {
        setDiscoveryError(
          "Saved interview status is inconsistent. Please reload the interview or return to history."
        );
        return;
      }

      reconciledAttemptsRef.current.add(attemptId);

      setRecoveryReady(false);
      setPendingAttemptId(null);
      setDiscoveryRevision((previous) => previous + 1);
    }, 0);

    return () => clearTimeout(timer);
  }, [
    userId,
    interviewId,
    recoveryAttemptId,
    recoveryReady,
    pendingAttemptId,
    recoveredCheckpoint,
    recovery.status,
    feedbackStatus,
  ]);

  const canRecoverCheckpoint =
    !recoveryAttemptId &&
    recoveredCheckpoint !== null &&
    recoveredCheckpoint.attemptId === pendingAttemptId &&
    validateTranscript(recoveredCheckpoint.transcript).valid;

  const reportUrl = feedbackId
    ? `/interview/${interviewId}/feedback?attempt=${encodeURIComponent(feedbackId)}`
    : "";

  const totalSeconds = duration * 60;

  const progress = Math.min(
    100,
    Math.max(0, (elapsed / Math.max(1, totalSeconds)) * 100)
  );

  const generateFeedback = useCallback(async () => {
    if (
      !mountedRef.current ||
      isSessionRunning() ||
      !navigator.onLine ||
      (
        status !== "ended" &&
        status !== "error" &&
        !(
          status === "idle" &&
          canRecoverCheckpoint &&
          recovery.status === "not-found"
        )
      ) ||
      submittingRef.current ||
      submittedRef.current
    ) {
      return;
    }

    if (!requestRef.current) {
      if (
        status === "idle" &&
        canRecoverCheckpoint &&
        recoveredCheckpoint &&
        recovery.status === "not-found"
      ) {
        const checkpoint = getInterviewCheckpoint(
          userId,
          interviewId
        );

        if (
          !checkpoint ||
          checkpoint.attemptId !== recoveredCheckpoint.attemptId ||
          !validateTranscript(checkpoint.transcript).valid
        ) {
          setFeedbackError(
            "The temporary conversation is no longer available."
          );

          setRecoveredCheckpoint(null);
          return;
        }

        requestRef.current = {
          interviewId,
          attemptId: checkpoint.attemptId,
          transcript: prepareTranscript(checkpoint.transcript),
          durationSeconds: checkpoint.durationSeconds,
        };
      } else {
        if (!attemptIdRef.current || !canGenerate) {
          return;
        }

        requestRef.current = {
          interviewId,
          attemptId: attemptIdRef.current,
          transcript: prepareTranscript(messages),
          durationSeconds: elapsed,
        };
      }
    }

    if (
      checkpointRevisionRef.current !== null &&
      checkpointRevisionRef.current !== getCheckpointRevision()
    ) {
      setFeedbackError(
        "This interview session is no longer available."
      );
      return;
    }

    submittingRef.current = true;

    const pendingId = requestRef.current.attemptId;

    invalidateCheckpointWriters();

    checkpointRevisionRef.current = getCheckpointRevision();

    setCheckpointAttemptId(null);

    saveInterviewCheckpoint(
      userId,
      interviewId,
      {
        attemptId: pendingId,
        transcript: requestRef.current.transcript,
        durationSeconds: requestRef.current.durationSeconds,
      }
    );

    savePendingFeedback(
      userId,
      interviewId,
      pendingId
    );

    setPendingAttemptId(pendingId);

    setFeedbackStatus("generating");
    setFeedbackError("");

    try {
      const result = await withRequestTimeout(
        completeInterview(requestRef.current),
        120000
      );

      if (!result.success || !result.feedbackId) {
        throw new Error(
          result.error || "Unable to generate feedback."
        );
      }

      if (!mountedRef.current) {
        return;
      }

      submittedRef.current = true;

      clearPendingFeedback(
        userId,
        interviewId,
        pendingId
      );

      clearInterviewCheckpoint(
        userId,
        interviewId,
        pendingId
      );

      setRecoveredCheckpoint(null);

      setPendingAttemptId(null);

      setFeedbackId(result.feedbackId);
      setFeedbackStatus("completed");

      router.push(
        `/interview/${interviewId}/feedback?attempt=${encodeURIComponent(
          result.feedbackId
        )}`
      );
    } catch (cause) {
      if (!mountedRef.current) {
        return;
      }

      setFeedbackError(
        cause instanceof RequestTimeoutError
          ? "Feedback is taking longer than expected. We will check whether your report has been saved."
          : cause instanceof Error
          ? cause.message
          : "Unable to generate feedback. Please try again."
      );

      setFeedbackStatus("error");
    } finally {
      submittingRef.current = false;
    }
  }, [
    userId,
    interviewId,
    messages,
    elapsed,
    canGenerate,
    canRecoverCheckpoint,
    recoveredCheckpoint,
    recovery.status,
    status,
    isSessionRunning,
    router,
  ]);

  const handleRecoverFeedback = async () => {
    if (
      !pendingAttemptId ||
      !isOnline ||
      !recovery.canRetry ||
      submittingRef.current ||
      submittedRef.current ||
      active ||
      connecting ||
      finalizing
    ) {
      return;
    }

    submittingRef.current = true;

    setFeedbackStatus("generating");
    setFeedbackError("");

    try {
      const result = await withRequestTimeout(
        retrySavedFeedback({
          interviewId,
          attemptId: pendingAttemptId,
        }),
        120000
      );

      if (!result.success || !result.feedbackId) {
        throw new Error(
          result.error || "Unable to recover feedback."
        );
      }

      if (!mountedRef.current) {
        return;
      }

      submittedRef.current = true;

      clearPendingFeedback(
        userId,
        interviewId,
        pendingAttemptId
      );

      clearInterviewCheckpoint(
        userId,
        interviewId,
        pendingAttemptId
      );

      setRecoveredCheckpoint(null);

      setPendingAttemptId(null);
      setFeedbackId(result.feedbackId);
      setFeedbackStatus("completed");

      router.push(
        `/interview/${interviewId}/feedback?attempt=${encodeURIComponent(
          result.feedbackId
        )}`
      );
    } catch (cause) {
      if (!mountedRef.current) {
        return;
      }

      setFeedbackError(
        cause instanceof RequestTimeoutError
          ? "Feedback is taking longer than expected. We will check whether your report has been saved."
          : cause instanceof Error
          ? cause.message
          : "Unable to recover feedback. Please try again."
      );

      setFeedbackStatus("error");
      refreshRecovery();
    } finally {
      submittingRef.current = false;
    }
  };

  const handleStart = () => {
    if (
      isSessionRunning() ||
      !voiceConsent ||
      !isOnline ||
      !recoveryReady ||
      Boolean(discoveryError) ||
      Boolean(recoveryAttemptId) ||
      Boolean(pendingAttemptId) ||
      startingRef.current ||
      submittingRef.current ||
      active ||
      connecting ||
      finalizing
    ) {
      return;
    }

    const existingCheckpoint = getInterviewCheckpoint(
      userId,
      interviewId
    );

    if (existingCheckpoint) {
      setRecoveredCheckpoint(existingCheckpoint);
      setPendingAttemptId(existingCheckpoint.attemptId);
      return;
    }

    startingRef.current = true;

    try {
      attemptIdRef.current = crypto.randomUUID();

      checkpointRevisionRef.current = getCheckpointRevision();

      setCheckpointAttemptId(attemptIdRef.current);

      submittedRef.current = false;
      requestRef.current = null;

      setFeedbackStatus("idle");
      setFeedbackError("");
      setFeedbackId("");

      void start(voiceConsent);
    } finally {
      startingRef.current = false;
    }
  };

  useEffect(() => {
    if (
      !isOnline ||
      !ended ||
      !canGenerate ||
      feedbackStatus !== "idle"
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      void generateFeedback();
    }, 300);

    return () => window.clearTimeout(timer);
  }, [
    isOnline,
    ended,
    canGenerate,
    feedbackStatus,
    generateFeedback,
  ]);

  useEffect(() => {
    const container = transcriptRef.current;

    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages]);

  const statusLabel = finalizing
    ? "Finalizing transcript"
    : generating
    ? "Analyzing interview"
    : feedbackStatus === "completed"
      ? "Feedback ready"
      : connecting
        ? "Connecting"
        : active
          ? speaking
            ? "Interviewer speaking"
            : muted
              ? "Microphone muted"
              : "Listening to you"
          : ended
            ? "Session ended"
            : status === "error"
              ? "Connection interrupted"
              : "Ready to begin";

  const interviewerLabel = finalizing
    ? "Completing your conversation..."
    : active
    ? speaking
      ? "Speaking..."
      : muted
        ? "Microphone paused"
        : "Listening to your answer"
    : connecting
      ? "Establishing connection..."
      : ended
        ? "Session completed"
        : status === "error"
          ? "Connection unavailable"
          : "Waiting to begin";

  if (!recoveryReady) {
    return (
      <div
        role="status"
        className="flex min-h-48 items-center justify-center gap-3 rounded-xl border border-border bg-card p-6"
      >
        <Loader2 className="size-5 animate-spin text-primary" />
        <span className="text-sm text-muted-foreground">
          Checking previous interview session...
        </span>
      </div>
    );
  }

  if (discoveryError) {
    return (
      <section className="mx-auto max-w-xl space-y-4">
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
          <div className="flex flex-col items-center text-center">
            <div className="mb-5 flex size-14 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-700">
              <AlertCircle className="size-7" />
            </div>

            <h2 className="text-xl font-semibold tracking-tight">
              Unable to check saved attempts
            </h2>

            <p
              role="alert"
              className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground"
            >
              {discoveryError}
            </p>

            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              This recovery check does not delete your saved answers
              or activate your microphone.
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-3">
            <Button
              type="button"
              className="w-full"
              disabled={!isOnline}
              onClick={() => {
                setDiscoveryError("");
                setRecoveryReady(false);
                setDiscoveryRevision((value) => value + 1);
              }}
            >
              <RefreshCw className="mr-2 size-4" />
              Retry recovery check
            </Button>

            <Button asChild variant="ghost" className="w-full">
              <Link href="/dashboard">
                <ArrowLeft className="mr-2 size-4" />
                Return to dashboard
              </Link>
            </Button>
          </div>
        </div>
      </section>
    );
  }

  if (pendingAttemptId && !active && !connecting && !finalizing) {
    const recoveryBusy =
      generating ||
      recovery.isChecking ||
      recovery.status === "idle";

    const recoveryReportUrl = recovery.feedbackId
      ? `/interview/${interviewId}/feedback?attempt=${encodeURIComponent(
          recovery.feedbackId
        )}`
      : "";

    return (
      <section className="mx-auto max-w-xl space-y-4">
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
          <div className="flex flex-col items-center text-center">
            <div className="mb-5 flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              {recoveryBusy ? (
                <Loader2 className="size-7 animate-spin" />
              ) : recovery.isCompleted ? (
                <CheckCircle2 className="size-7" />
              ) : (
                <RefreshCw className="size-7" />
              )}
            </div>

            <h2 className="text-xl font-semibold tracking-tight">
              {generating
                ? "Preparing your feedback"
                : recovery.isCompleted
                  ? "Your feedback is ready"
                  : recoveryBusy
                    ? "Checking your interview"
                    : "Recover your interview"}
            </h2>

            <p
              role="status"
              aria-live="polite"
              className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground"
            >
              {generating
                ? "Your answers are being analyzed. You can return to this interview if the request is interrupted."
                : recovery.status === "processing"
                  ? "Your feedback is still being generated. We will check its status automatically."
                  : recovery.isCompleted
                    ? "Your performance report has been saved successfully."
                    : recovery.canRetry
                      ? "Your saved interview can be analyzed again without restarting the microphone."
                      : recovery.status === "not-found"
                        ? "No saved attempt was found on the server."
                        : recovery.status === "deleted"
                          ? "This interview attempt has been deleted."
                          : recovery.error ||
                            "Checking the status of your previous attempt."}
            </p>
          </div>

          <div className="mt-6 space-y-3 rounded-xl border border-border bg-background p-4 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">
                Microphone
              </span>
              <span className="flex items-center gap-2 font-medium">
                <MicOff className="size-4" />
                Off
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">
                Feedback status
              </span>
              <span className="font-medium">
                {generating
                  ? "Generating"
                  : recovery.isCompleted
                    ? "Completed"
                    : recovery.canRetry
                      ? "Ready to retry"
                      : recovery.status === "processing"
                        ? "Processing"
                        : recovery.status === "deleted"
                          ? "Deleted"
                          : recovery.status === "not-found"
                            ? "Not saved"
                            : recovery.status === "paused"
                              ? "Paused"
                              : recovery.status === "error"
                                ? "Unavailable"
                                : "Checking"}
              </span>
            </div>
          </div>

          {recoveredCheckpoint &&
            recovery.status === "not-found" && (
              <div className="mt-4 rounded-xl border border-primary/20 bg-primary/5 p-4">
                <h3 className="text-sm font-semibold">
                  Interrupted conversation found
                </h3>

                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {canRecoverCheckpoint
                    ? "Your browser preserved answers from your previous session."
                    : "A conversation was recovered, but it does not contain enough valid answers for feedback."}
                </p>

                <div className="mt-3 flex flex-wrap gap-4 text-xs font-medium">
                  <span>
                    {formatTime(recoveredCheckpoint.durationSeconds)}
                    {" "}captured
                  </span>

                  <span>
                    {recoveredCheckpoint.transcript.length}
                    {" "}messages
                  </span>
                </div>
              </div>
            )}

          {!isOnline && (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-amber-500/20 bg-amber-500/10 p-3 text-sm">
              <WifiOff className="size-4 shrink-0" />
              You are offline. Reconnect to continue.
            </div>
          )}

          {feedbackError && !generating && (
            <p
              role="alert"
              className="mt-4 rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive"
            >
              {feedbackError}
            </p>
          )}

          <div className="mt-6 flex flex-col gap-3">
            {generating ? (
              <Button disabled className="w-full">
                <Loader2 className="mr-2 size-4 animate-spin" />
                Generating feedback...
              </Button>
            ) : recovery.isCompleted && recoveryReportUrl ? (
              <Button asChild className="w-full">
                <Link
                  href={recoveryReportUrl}
                  onClick={() => {
                    clearPendingFeedback(
                      userId,
                      interviewId,
                      pendingAttemptId
                    );

                    clearInterviewCheckpoint(
                      userId,
                      interviewId,
                      pendingAttemptId
                    );

                    setRecoveredCheckpoint(null);
                  }}
                >
                  <ClipboardCheck className="mr-2 size-4" />
                  View feedback report
                </Link>
              </Button>
            ) : recovery.canRetry ? (
              <Button
                className="w-full"
                disabled={!isOnline}
                onClick={() => void handleRecoverFeedback()}
              >
                <RefreshCw className="mr-2 size-4" />
                Retry saved feedback
              </Button>
            ) : recovery.status === "not-found" &&
              (canGenerate || canRecoverCheckpoint) ? (
              <Button
                className="w-full"
                disabled={!isOnline}
                onClick={() => void generateFeedback()}
              >
                <ClipboardCheck className="mr-2 size-4" />
                {canRecoverCheckpoint
                  ? "Generate partial feedback"
                  : "Submit feedback again"}
              </Button>
            ) : (
              <Button
                variant="outline"
                className="w-full"
                disabled={!isOnline || recoveryBusy}
                onClick={refreshRecovery}
              >
                <RefreshCw className="mr-2 size-4" />
                Check feedback status
              </Button>
            )}

            {!generating && !recoveryBusy && (
              <Button
                variant="outline"
                className="w-full"
                disabled={!isOnline}
                onClick={() => {
                  if (
                    submittingRef.current ||
                    startingRef.current
                  ) {
                    return;
                  }

                  const checkpoint = getInterviewCheckpoint(
                    userId,
                    interviewId
                  );

                  if (checkpoint) {
                    const confirmed = window.confirm(
                      "Starting fresh will discard the conversation stored in this browser. Any answers already saved on the server and completed reports will remain available in your history. Continue?"
                    );

                    if (!confirmed) {
                      return;
                    }

                    const cleared = clearInterviewCheckpoint(
                      userId,
                      interviewId,
                      checkpoint.attemptId
                    );

                    if (!cleared) {
                      setFeedbackError(
                        "The local conversation could not be cleared. Please try again."
                      );
                      return;
                    }

                    clearPendingFeedback(
                      userId,
                      interviewId,
                      checkpoint.attemptId
                    );
                  } else {
                    const confirmed = window.confirm(
                      "Start a fresh interview? Previous server-saved attempts and reports will remain available in your history."
                    );

                    if (!confirmed) {
                      return;
                    }
                  }

                  // A full navigation intentionally resets all interview state.
                  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
                  window.location.assign(
                    `/interview/${encodeURIComponent(interviewId)}?fresh=1`
                  );
                }}
              >
                Start a fresh interview
              </Button>
            )}

            <Button
              asChild
              variant="outline"
              className="w-full"
            >
              <Link href="/history">
                View interview history
              </Link>
            </Button>

            <Button
              asChild
              variant="ghost"
              className="w-full"
            >
              <Link href="/dashboard">
                <ArrowLeft className="mr-2 size-4" />
                Return to dashboard
              </Link>
            </Button>
          </div>
        </div>

        <p className="text-center text-xs leading-relaxed text-muted-foreground">
          Recovering feedback does not activate your microphone.
          Saved answers are processed securely on the server.
        </p>
      </section>
    );
  }

  return (
    <section className="space-y-5">
      {/* Session status and timer */}

      <div className="rounded-xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="status"
            className="flex items-center gap-2.5"
          >
            <span
              className={[
                "size-2.5 shrink-0 rounded-full",
                active
                  ? "bg-primary"
                  : connecting || finalizing || generating
                    ? "bg-amber-500 motion-safe:animate-pulse"
                    : status === "error"
                      ? "bg-destructive"
                      : "bg-muted-foreground/40",
              ].join(" ")}
            />

            <span className="text-sm font-medium">
              {statusLabel}
            </span>
          </div>

          <div className="flex items-center gap-2 text-sm tabular-nums">
            <Clock3 className="size-4 text-muted-foreground" />

            <span className="font-semibold">
              {formatTime(elapsed)}
            </span>

            <span className="text-muted-foreground">
              / {formatTime(totalSeconds)}
            </span>
          </div>
        </div>

        <div
          role="progressbar"
          aria-label="Interview time elapsed"
          aria-valuemin={0}
          aria-valuemax={totalSeconds}
          aria-valuenow={Math.min(elapsed, totalSeconds)}
          className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-700 motion-reduce:transition-none"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Main interview workspace */}

      <div className="grid items-stretch gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col rounded-2xl border border-border bg-card p-3">
          {/* AI interviewer */}

          <div className="relative flex min-h-72 flex-1 flex-col overflow-hidden rounded-xl bg-primary/5 p-5">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-20 size-64 rounded-full border border-primary/10"
            />

            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -left-20 size-64 rounded-full border border-primary/10"
            />

            <div className="relative flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-primary/10 bg-card px-2.5 py-1.5 text-xs font-medium text-primary">
                <AudioLines className="size-3.5" />
                AI interviewer
              </span>

              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Wifi className="size-3.5" />
                {finalizing
                  ? "Finalizing"
                  : active
                    ? "Connected"
                    : "Voice session"}
              </span>
            </div>

            <div className="relative flex flex-1 flex-col items-center justify-center py-6 text-center">
              <div
                className={[
                  "flex size-20 items-center justify-center rounded-full bg-primary text-primary-foreground",
                  "ring-8 ring-primary/10 transition-shadow duration-300",
                  speaking
                    ? "shadow-lg shadow-primary/20"
                    : "",
                ].join(" ")}
              >
                <AudioLines className="size-9" />
              </div>

              <h2 className="mt-5 text-xl font-semibold tracking-tight">
                AI Interviewer
              </h2>

              <Waveform speaking={active && speaking} />

              <p className="text-sm font-medium text-primary">
                {interviewerLabel}
              </p>
            </div>
          </div>

          {/* Candidate microphone */}

          <div className="mt-3 flex items-center gap-3 rounded-xl border border-border p-4">
            <div
              className={[
                "flex size-12 shrink-0 items-center justify-center rounded-xl",
                active && !muted
                  ? "bg-primary/10 text-primary"
                  : "bg-muted text-muted-foreground",
              ].join(" ")}
            >
              {muted || !active ? (
                <MicOff className="size-5" />
              ) : (
                <Mic className="size-5" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="truncate text-sm font-semibold">
                {userName || "Candidate"}
              </h3>

              <p className="mt-1 text-xs text-muted-foreground">
                {active
                  ? muted
                    ? "Microphone muted"
                    : "Microphone enabled"
                  : connecting
                    ? "Preparing microphone"
                    : "Microphone off"}
              </p>
            </div>

            <span
              className={[
                "size-2.5 shrink-0 rounded-full",
                active && !muted
                  ? "bg-primary"
                  : "bg-muted-foreground/40",
              ].join(" ")}
            />
          </div>
        </div>

        {/* Live transcript */}

        <div className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card">
          <header className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="flex size-9 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <MessageSquare className="size-4" />
              </div>

              <div>
                <h2 className="text-sm font-semibold">
                  Live transcript
                </h2>

                <p className="mt-0.5 text-xs text-muted-foreground">
                  Your conversation in real time
                </p>
              </div>
            </div>

            {(active || finalizing) && (
              <span
                role="status"
                className="flex items-center gap-1.5 text-xs font-medium text-primary"
              >
                <span className="size-1.5 rounded-full bg-primary motion-safe:animate-pulse" />
                {finalizing ? "Finalizing" : "Live"}
              </span>
            )}
          </header>

          <div
            ref={transcriptRef}
            tabIndex={0}
            aria-label="Interview conversation"
            className="h-80 space-y-4 overflow-y-auto overscroll-contain p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring xl:h-[380px]"
          >
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center px-5 text-center">
                <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                  <MessageSquare className="size-6" />
                </div>

                <h3 className="text-sm font-medium">
                  No conversation yet
                </h3>

                <p className="mt-2 max-w-56 text-xs leading-relaxed text-muted-foreground">
                  Your questions and answers will appear
                  here when the interview begins.
                </p>
              </div>
            ) : (
              messages.map((message, index) => {
                const isUser = message.role === "user";

                return (
                  <div
                    key={index}
                    className={[
                      "flex items-start gap-2.5",
                      isUser ? "flex-row-reverse" : "",
                    ].join(" ")}
                  >
                    <div
                      className={[
                        "flex size-7 shrink-0 items-center justify-center rounded-lg",
                        isUser
                          ? "bg-muted text-muted-foreground"
                          : "bg-primary/10 text-primary",
                      ].join(" ")}
                    >
                      {isUser ? (
                        <Mic className="size-3.5" />
                      ) : (
                        <AudioLines className="size-3.5" />
                      )}
                    </div>

                    <div
                      className={[
                        "min-w-0 max-w-[88%]",
                        isUser ? "text-right" : "",
                      ].join(" ")}
                    >
                      <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                        {isUser ? "You" : "Interviewer"}
                      </p>

                      <div
                        className={[
                          "break-words rounded-xl px-3.5 py-3 text-left text-sm leading-relaxed",
                          isUser
                            ? "border border-border bg-card"
                            : "bg-primary/5",
                        ].join(" ")}
                      >
                        {message.content}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <footer className="mt-auto border-t border-border px-5 py-3">
            <p className="text-xs leading-relaxed text-muted-foreground">
              Live transcription may contain inaccuracies.
            </p>
          </footer>
        </div>
      </div>

      {/* Voice and AI processing consent */}

      {!active &&
        !connecting &&
        !finalizing &&
        !generating &&
        feedbackStatus === "idle" &&
        !canGenerate && (
          <div className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-start gap-3">
              <ShieldCheck
                className="mt-0.5 size-5 shrink-0 text-primary"
                aria-hidden="true"
              />

              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold">
                  Before you begin
                </h3>

                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  Your microphone audio and relevant interview
                  context are processed by Google Gemini.
                  Your transcript may be saved and processed
                  to generate AI-powered feedback. Temporary
                  transcript checkpoints may also be stored
                  in this browser tab to recover interrupted
                  interviews for up to two hours after the
                  last checkpoint update.
                  Avoid sharing confidential or sensitive information.
                </p>

                <label className="mt-4 flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={voiceConsent}
                    onChange={(event) =>
                      setVoiceConsent(event.target.checked)
                    }
                    className="mt-0.5 size-4 shrink-0 accent-primary"
                  />

                  <span className="text-sm leading-relaxed">
                    I agree to the audio and transcript
                    processing described above for this
                    interview.
                  </span>
                </label>

                <Link
                  href="/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-block text-xs font-medium text-primary underline underline-offset-4"
                >
                  Read our privacy policy
                </Link>
              </div>
            </div>
          </div>
        )}

      {/* Network status */}

      {!isOnline && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-amber-500/25 bg-amber-500/5 p-4"
        >
          <WifiOff className="mt-0.5 size-5 shrink-0 text-amber-700" />

          <div>
            <h3 className="text-sm font-semibold">
              You are offline
            </h3>

            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Restore your internet connection to start an
              interview or generate feedback. Any captured
              conversation remains available on this page.
            </p>
          </div>
        </div>
      )}

      {isOnline &&
        status === "error" &&
        (error.startsWith("Your internet connection was lost") ||
          error.startsWith("You are offline")) && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4"
          >
            <Wifi className="mt-0.5 size-5 shrink-0 text-primary" />

            <div>
              <h3 className="text-sm font-semibold">
                Network connection restored
              </h3>

              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {canGenerate
                  ? "You can generate partial feedback from your captured answers."
                  : "You can try starting your interview again."}
              </p>
            </div>
          </div>
        )}

      {/* Interview controls */}

      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-center gap-3">
          {active ? (
            <>
              <Button
                type="button"
                variant={muted ? "secondary" : "outline"}
                onClick={toggleMute}
                aria-label={
                  muted
                    ? "Unmute microphone"
                    : "Mute microphone"
                }
                aria-pressed={muted}
                className="h-12 gap-2 px-4"
              >
                {muted ? (
                  <MicOff className="size-4" />
                ) : (
                  <Mic className="size-4" />
                )}

                {muted ? "Unmute" : "Mute"}
              </Button>

              <Button
                type="button"
                variant="destructive"
                onClick={() => stop()}
                className="h-12 gap-2 px-5"
              >
                <PhoneOff className="size-4" />
                End interview
              </Button>
            </>
          ) : connecting ? (
            <>
              <Button disabled className="h-12 gap-2">
                <Loader2 className="size-4 motion-safe:animate-spin" />
                Connecting...
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={cancelConnection}
                className="h-12"
              >
                Cancel
              </Button>
            </>
          ) : finalizing ? (
            <Button
              type="button"
              disabled
              className="h-12 gap-2"
            >
              <Loader2 className="size-4 motion-safe:animate-spin" />
              Finalizing transcript...
            </Button>
          ) : generating ? (
            <Button disabled className="h-12 gap-2">
              <Loader2 className="size-4 motion-safe:animate-spin" />
              Analyzing interview...
            </Button>
          ) : feedbackStatus === "completed" ? (
            <Button asChild className="h-12 gap-2">
              <Link href={reportUrl}>
                <ClipboardCheck className="size-4" />
                View performance report
              </Link>
            </Button>
          ) : feedbackStatus === "error" ? (
            <Button
              type="button"
              onClick={() => void generateFeedback()}
              disabled={!isOnline}
              className="h-12 gap-2"
            >
              <RefreshCw className="size-4" />
              Retry feedback
            </Button>
          ) : status === "error" && canGenerate ? (
            <Button
              type="button"
              onClick={() => void generateFeedback()}
              disabled={!isOnline}
              className="h-12 gap-2"
            >
              <ClipboardCheck className="size-4" />
              Generate partial feedback
            </Button>
          ) : (
            <Button
              type="button"
              onClick={() => void handleStart()}
              disabled={!voiceConsent || !isOnline}
              className="h-12 gap-2 px-6"
            >
              <Mic className="size-4" />

              {ended
                ? "Start new session"
                : status === "error"
                  ? "Try again"
                  : "Start interview"}
            </Button>
          )}

          {!active && !connecting && !finalizing && !generating && (
            <Button asChild variant="ghost" className="h-12">
              <Link href="/dashboard">
                <ArrowLeft className="size-4" />
                Dashboard
              </Link>
            </Button>
          )}
        </div>

        <p className="mt-3 text-center text-xs leading-relaxed text-muted-foreground">
          {active
            ? "Speak naturally. You can mute your microphone or end the interview at any time."
            : connecting
              ? "Allow microphone access when prompted by your browser."
              : finalizing
                ? "Your microphone is off. Please wait while we capture the remaining transcript."
                : generating
                  ? "Please keep this page open while your report is prepared."
                : "Your microphone is only enabled during interview setup and the live session."}
        </p>
      </div>

      {/* Connection errors */}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/5 p-4"
        >
          <AlertCircle className="mt-0.5 size-5 shrink-0 text-destructive" />

          <div>
            <h3 className="text-sm font-semibold text-destructive">
              Connection issue
            </h3>

            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {error}
            </p>
          </div>
        </div>
      )}

      {/* Feedback generation */}

      {generating && (
        <div
          role="status"
          className="rounded-2xl border border-primary/15 bg-primary/5 p-6 text-center sm:p-8"
        >
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Loader2 className="size-6 motion-safe:animate-spin" />
          </div>

          <h3 className="mt-4 text-lg font-semibold">
            Preparing your performance report
          </h3>

          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            We are analyzing your answers, communication,
            strengths and areas for improvement.
          </p>

          <div className="mx-auto mt-5 h-1.5 max-w-56 overflow-hidden rounded-full bg-primary/10">
            <div className="h-full w-full rounded-full bg-primary/60 motion-safe:animate-pulse" />
          </div>

          <p className="mt-3 text-xs text-muted-foreground">
            This may take a minute or two.
          </p>
        </div>
      )}

      {feedbackStatus === "error" && (
        <div
          role="alert"
          className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-5"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 size-5 shrink-0 text-amber-700" />

            <div>
              <h3 className="text-sm font-semibold">
                Feedback could not be generated
              </h3>

              <p className="mt-2 text-sm text-muted-foreground">
                {feedbackError}
              </p>

              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                Your conversation is still available on
                this page. Use Retry feedback without
                repeating the interview.
              </p>
            </div>
          </div>
        </div>
      )}

      {feedbackStatus === "completed" && (
        <div className="flex items-center gap-3 rounded-xl border border-primary/15 bg-primary/5 p-5">
          <CheckCircle2 className="size-5 shrink-0 text-primary" />

          <p className="text-sm font-medium">
            Your performance report is ready.
          </p>
        </div>
      )}

      {ended && !canGenerate && (
        <div className="rounded-xl border border-border bg-card p-4 text-sm leading-relaxed text-muted-foreground">
          {transcriptValidation.error ||
            "This conversation cannot be used to generate feedback."}
        </div>
      )}

      {status === "error" &&
        canGenerate &&
        feedbackStatus === "idle" && (
          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="text-sm font-semibold">
              Your conversation is still available
            </h3>

            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Your connection ended unexpectedly. You can
              generate partial feedback using the answers
              captured so far.
            </p>
          </div>
        )}

      {/* Preparation guidance */}

      {status === "idle" && (
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            {
              icon: Headphones,
              title: "Find a quiet space",
              description:
                "Use headphones for a clearer conversation.",
            },
            {
              icon: Mic,
              title: "Speak naturally",
              description:
                "Answer as you would in a real interview.",
            },
            {
              icon: ShieldCheck,
              title: "Private practice",
              description:
                "Your interview belongs to your account.",
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.title}
                className="flex items-start gap-3 rounded-xl border border-border bg-card p-4"
              >
                <Icon className="mt-0.5 size-5 shrink-0 text-primary" />

                <div>
                  <h3 className="text-sm font-medium">
                    {item.title}
                  </h3>

                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
