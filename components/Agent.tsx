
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
} from "lucide-react";

import Link from "next/link";

import { useGeminiLive } from "@/hooks/useGeminiLive";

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

  const active = status === "active";
  const connecting = status === "connecting";
  const ended = status === "ended";

  const statusLabel = connecting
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
                : connecting
                  ? "animate-pulse bg-amber-500"
                  : "bg-neutral-500"
            }`}
          />

          <span>{statusLabel}</span>
        </div>

        <div className="flex items-center gap-2 text-sm tabular-nums opacity-70">
          <Clock3 className="size-4" />
          {formatTime(elapsed)} / {formatTime(duration * 60)}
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
            <h3 className="font-semibold">AI Interviewer</h3>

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
            <h3 className="font-semibold">{userName}</h3>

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

      {ended && (
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm">
          Your voice session has ended. Feedback generation
          will be connected in the next update.
        </div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-3 py-3">

        {active ? (
          <>
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? "Unmute microphone" : "Mute microphone"}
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
        ) : (
          <button
            type="button"
            onClick={() => void start()}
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

        {!active && !connecting && (
          <Link
            href="/"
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
