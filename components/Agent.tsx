
"use client";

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
} from "lucide-react";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { useGeminiLive } from "@/hooks/useGeminiLive";
import { completeInterview } from "@/lib/actions/feedback.action";
import type { FeedbackRequest } from "@/lib/schemas/feedback";

type FeedbackStatus =
  | "idle"
  | "generating"
  | "completed"
  | "error";

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(
    remainder
  ).padStart(2, "0")}`;
}

export default function Agent({
  interviewId,
  userName,
}: {
  interviewId: string;
  userName: string;
}) {
  const router = useRouter();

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
    toggleMute,
  } = useGeminiLive(interviewId);

  const [feedbackStatus, setFeedbackStatus] =
    useState<FeedbackStatus>("idle");

  const [feedbackError, setFeedbackError] = useState("");

  const [feedbackId, setFeedbackId] = useState("");

  const attemptIdRef = useRef<string | null>(null);

  const submittingRef = useRef(false);

  const submittedRef = useRef(false);

  const requestRef = useRef<FeedbackRequest | null>(null);

  const transcriptEndRef = useRef<HTMLDivElement>(null);

  const active = status === "active";
  const connecting = status === "connecting";
  const ended = status === "ended";

  const generating = feedbackStatus === "generating";

  const answerLength = messages
    .filter((message) => message.role === "user")
    .reduce(
      (total, message) => total + message.content.trim().length,
      0
    );

  const canGenerate =
    messages.length >= 2 && answerLength >= 20;

  const reportUrl = feedbackId
    ? `/interview/${interviewId}/feedback?attempt=${encodeURIComponent(feedbackId)}`
    : "";

  const generateFeedback = useCallback(async () => {
    if (submittingRef.current || submittedRef.current) {
      return;
    }

    if (!requestRef.current) {
      if (!attemptIdRef.current || !canGenerate) {
        return;
      }

      requestRef.current = {
        interviewId,
        attemptId: attemptIdRef.current,
        transcript: messages
          .filter((message) => message.content.trim())
          .map((message) => ({
            role: message.role,
            content: message.content.trim(),
          })),
        durationSeconds: elapsed,
      };
    }

    submittingRef.current = true;

    setFeedbackStatus("generating");
    setFeedbackError("");

    try {
      const result = await completeInterview(
        requestRef.current
      );

      if (!result.success || !result.feedbackId) {
        throw new Error(
          result.error || "Unable to generate feedback."
        );
      }

      submittedRef.current = true;

      setFeedbackId(result.feedbackId);
      setFeedbackStatus("completed");

      router.push(
        `/interview/${interviewId}/feedback?attempt=${encodeURIComponent(
          result.feedbackId
        )}`
      );
    } catch (cause) {
      setFeedbackError(
        cause instanceof Error
          ? cause.message
          : "Unable to generate feedback. Please try again."
      );

      setFeedbackStatus("error");
    } finally {
      submittingRef.current = false;
    }
  }, [
    interviewId,
    messages,
    elapsed,
    canGenerate,
    router,
  ]);

  const handleStart = async () => {
    if (submittingRef.current || active || connecting) {
      return;
    }

    attemptIdRef.current = crypto.randomUUID();

    submittedRef.current = false;
    requestRef.current = null;

    setFeedbackStatus("idle");
    setFeedbackError("");
    setFeedbackId("");

    await start();
  };

  useEffect(() => {
    if (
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
    ended,
    canGenerate,
    feedbackStatus,
    generateFeedback,
  ]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({
      behavior: "auto",
      block: "nearest",
    });
  }, [messages]);

  const statusLabel = generating
    ? "Generating your feedback"
    : feedbackStatus === "completed"
      ? "Feedback ready"
      : connecting
        ? "Connecting..."
        : active
          ? speaking
            ? "Interviewer speaking"
            : muted
              ? "Microphone muted"
              : "Listening to you"
          : ended
            ? "Interview completed"
            : status === "error"
              ? "Connection interrupted"
              : "Ready to begin";

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm">
          <span
            className={`size-2 rounded-full ${
              active
                ? "bg-emerald-500"
                : connecting || generating
                  ? "animate-pulse bg-amber-500"
                  : "bg-neutral-500"
            }`}
          />

          <span>{statusLabel}</span>
        </div>

        <div className="flex items-center gap-2 text-sm tabular-nums opacity-70">
          <Clock3 className="size-4" />

          {formatTime(elapsed)} /{" "}
          {formatTime(duration * 60)}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-2xl border border-current/10 p-8">
          <div
            className={`flex size-24 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500 ${
              speaking ? "animate-pulse" : ""
            }`}
          >
            <AudioLines className="size-10" />
          </div>

          <div className="text-center">
            <h3 className="font-semibold">
              AI Interviewer
            </h3>

            <p className="mt-1 text-sm opacity-60">
              {speaking
                ? "Speaking..."
                : active
                  ? "Listening..."
                  : "Gemini Live"}
            </p>
          </div>
        </div>

        <div className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-2xl border border-current/10 p-8">
          <div className="flex size-24 items-center justify-center rounded-full bg-current/5">
            {muted ? (
              <MicOff className="size-9 opacity-50" />
            ) : (
              <Mic className="size-9 opacity-70" />
            )}
          </div>

          <div className="text-center">
            <h3 className="font-semibold">
              {userName}
            </h3>

            <p className="mt-1 text-sm opacity-60">
              {muted ? "Muted" : "Candidate"}
            </p>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-current/10">
        <div className="flex items-center gap-2 border-b border-current/10 px-5 py-4">
          <MessageSquare className="size-4 opacity-60" />

          <h3 className="text-sm font-medium">
            Live transcript
          </h3>
        </div>

        <div className="flex max-h-96 min-h-40 flex-col gap-4 overflow-y-auto p-5">
          {messages.length === 0 ? (
            <p className="py-8 text-center text-sm opacity-50">
              Your conversation will appear here.
            </p>
          ) : (
            messages.map((message, index) => (
              <div
                key={index}
                className={`rounded-xl p-4 ${
                  message.role === "user"
                    ? "bg-current/5"
                    : "border border-current/10"
                }`}
              >
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide opacity-60">
                  {message.role === "user"
                    ? "You"
                    : "Interviewer"}
                </p>

                <p className="text-sm leading-relaxed">
                  {message.content}
                </p>
              </div>
            ))
          )}

          <div ref={transcriptEndRef} />
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400"
        >
          {error}
        </div>
      )}

      {generating && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col items-center gap-4 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-8 text-center"
        >
          <div className="flex size-14 items-center justify-center rounded-full bg-emerald-500/10">
            <Loader2 className="size-6 animate-spin text-emerald-500" />
          </div>

          <div className="space-y-2">
            <h3 className="text-lg font-semibold">
              Preparing your performance report
            </h3>

            <p className="max-w-md text-sm opacity-70">
              We are saving your interview and analyzing
              your answers, strengths and areas for improvement.
              This may take a minute or two.
            </p>
          </div>

          <p className="text-xs opacity-50">
            Please keep this page open.
          </p>
        </div>
      )}

      {feedbackStatus === "error" && (
        <div
          role="alert"
          className="space-y-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-5"
        >
          <h3 className="font-semibold">
            Feedback could not be generated
          </h3>

          <p className="text-sm opacity-80">
            {feedbackError}
          </p>

          <p className="text-xs opacity-60">
            Your conversation is still available on this page.
            You can retry without repeating the interview.
          </p>

          <button
            type="button"
            onClick={() => void generateFeedback()}
            className="flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-800"
          >
            <RefreshCw className="size-4" />
            Retry feedback
          </button>
        </div>
      )}

      {feedbackStatus === "completed" && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-5">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="size-5 text-emerald-500" />

            <span className="text-sm font-medium">
              Your performance report is ready.
            </span>
          </div>

          <Link
            href={reportUrl}
            className="flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm text-white"
          >
            <ClipboardCheck className="size-4" />
            View report
          </Link>
        </div>
      )}

      {ended && !canGenerate && (
        <div className="rounded-xl border border-current/10 p-4 text-sm opacity-70">
          This session does not contain enough conversation
          to generate meaningful feedback. Start a new
          interview and answer at least one question.
        </div>
      )}

      {status === "error" &&
        canGenerate &&
        feedbackStatus === "idle" && (
          <div className="space-y-3 rounded-xl border border-current/10 p-5">
            <p className="text-sm">
              Your connection ended unexpectedly.
              You can still request feedback for the
              conversation captured so far.
            </p>

            <button
              type="button"
              onClick={() => void generateFeedback()}
              className="flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm text-white"
            >
              <ClipboardCheck className="size-4" />
              Generate partial feedback
            </button>
          </div>
        )}

      <div className="flex flex-wrap items-center justify-center gap-3 py-3">
        {active ? (
          <>
            <button
              type="button"
              onClick={toggleMute}
              aria-label={
                muted
                  ? "Unmute microphone"
                  : "Mute microphone"
              }
              aria-pressed={muted}
              className="flex size-12 items-center justify-center rounded-full border border-current/15 transition-colors hover:bg-current/5"
            >
              {muted ? (
                <MicOff className="size-5" />
              ) : (
                <Mic className="size-5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => stop()}
              className="flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-red-700"
            >
              <PhoneOff className="size-4" />
              End interview
            </button>
          </>
        ) : connecting ? (
          <>
            <button
              disabled
              className="flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm text-white opacity-70"
            >
              <Loader2 className="size-4 animate-spin" />
              Connecting...
            </button>

            <button
              type="button"
              onClick={() => stop()}
              className="rounded-xl border border-current/15 px-5 py-3 text-sm"
            >
              Cancel
            </button>
          </>
        ) : generating ? (
          <button
            disabled
            className="flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm text-white opacity-70"
          >
            <Loader2 className="size-4 animate-spin" />
            Analyzing interview...
          </button>
        ) : feedbackStatus === "error" ? null : (
          <button
            type="button"
            onClick={() => void handleStart()}
            className="flex items-center gap-2 rounded-xl bg-emerald-700 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-emerald-800"
          >
            <Mic className="size-4" />

            {ended
              ? "Start new session"
              : status === "error"
                ? "Try again"
                : "Start interview"}
          </button>
        )}

        {!active && !connecting && !generating && (
          <Link
            href="/dashboard"
            className="flex items-center gap-2 px-4 py-3 text-sm opacity-70 hover:opacity-100"
          >
            <ArrowLeft className="size-4" />
            Dashboard
          </Link>
        )}
      </div>
    </section>
  );
}
