
import Link from "next/link";
import dayjs from "dayjs";
import {
  Code2,
  MessageSquare,
  Layers3,
  CalendarDays,
  Clock3,
  ArrowUpRight,
  RotateCcw,
  RefreshCw,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import DeleteInterviewButton from "@/components/DeleteInterviewButton";
import type { PendingFeedbackAttempt } from "@/lib/feedback-discovery";

interface InterviewCardProps {
  interview: Pick<
    Interview,
    | "id"
    | "role"
    | "level"
    | "type"
    | "techstack"
    | "duration"
    | "createdAt"
  >;

  feedback: Pick<
    Feedback,
    | "id"
    | "totalScore"
    | "createdAt"
  > | null;

  pendingFeedback?: PendingFeedbackAttempt | null;
  recoveryUnavailable?: boolean;
}

export default function InterviewCard({
  interview,
  feedback,
  pendingFeedback = null,
  recoveryUnavailable = false,
}: InterviewCardProps) {
  const isProcessing =
    pendingFeedback?.status === "processing";

  const roomUrl = `/interview/${encodeURIComponent(interview.id)}`;
  const freshUrl = `${roomUrl}?fresh=1`;

  const recoveryUrl = pendingFeedback
    ? `${roomUrl}?recover=${encodeURIComponent(pendingFeedback.attemptId)}`
    : null;

  const statusLabel = pendingFeedback
    ? isProcessing
      ? "Processing feedback"
      : "Feedback pending"
    : recoveryUnavailable
      ? "Recovery status unknown"
      : feedback
        ? "Completed"
        : "Ready to practice";

  const actionLabel = pendingFeedback
    ? isProcessing
      ? "Check status"
      : "Recover feedback"
    : feedback
      ? "View feedback"
      : recoveryUnavailable
        ? "Open interview"
        : "Start interview";
  const normalizedType = /mix/i.test(interview.type)
    ? "Mixed"
    : interview.type;

  const Icon =
    normalizedType === "Technical"
      ? Code2
      : normalizedType === "Behavioral"
        ? MessageSquare
        : Layers3;

  const date = dayjs(
    feedback?.createdAt ?? interview.createdAt
  );

  const formattedDate = date.isValid()
    ? date.format("MMM D, YYYY")
    : "Date unavailable";

  const technologies = Array.isArray(interview.techstack)
    ? interview.techstack
    : [];

  const score =
    typeof feedback?.totalScore === "number" &&
    Number.isFinite(feedback.totalScore)
      ? Math.max(0, Math.min(100, feedback.totalScore))
      : null;

  const reportUrl = feedback
    ? `/interview/${interview.id}/feedback?attempt=${encodeURIComponent(feedback.id)}`
    : null;

  return (
    <article className="flex min-w-0 flex-col rounded-xl border border-border bg-card p-5 transition-[border-color,box-shadow] duration-200 hover:border-primary/30 hover:shadow-sm interactive-card">

      <div className="flex items-start justify-between gap-3">
        <div className="flex size-11 items-center justify-center rounded-xl bg-secondary text-primary">
          <Icon className="size-5" strokeWidth={1.8} />
        </div>

        <span
          className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
            pendingFeedback || recoveryUnavailable
              ? "bg-amber-50 text-amber-800"
              : "bg-secondary text-primary"
          }`}
        >
          {statusLabel}
        </span>
      </div>

      <h3 className="mt-5 break-words text-lg font-semibold tracking-tight">
        {interview.role}
      </h3>

      <p className="mt-1 text-xs text-muted-foreground">
        {[normalizedType, interview.level]
          .filter(Boolean)
          .join(" · ")}
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <CalendarDays className="size-3.5" />
          {formattedDate}
        </span>

        {interview.duration && (
          <span className="flex items-center gap-1.5">
            <Clock3 className="size-3.5" />
            {interview.duration} min
          </span>
        )}
      </div>

      {technologies.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {technologies.slice(0, 3).map((tech, index) => (
            <span
              key={`${tech}-${index}`}
              className="max-w-full truncate rounded-md border border-border px-2 py-1 text-[11px] text-muted-foreground"
            >
              {tech}
            </span>
          ))}

          {technologies.length > 3 && (
            <span className="rounded-md border border-border px-2 py-1 text-[11px] text-muted-foreground">
              +{technologies.length - 3}
            </span>
          )}
        </div>
      )}

      <div className="mt-5 flex-1">
        {pendingFeedback ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
            <div className="flex items-center gap-2 text-sm font-medium text-amber-900">
              <RefreshCw
                className="size-4 shrink-0"
                aria-hidden="true"
              />
              {isProcessing
                ? "Feedback in progress"
                : "Your answers are saved"}
            </div>

            <p className="mt-2 text-xs leading-relaxed text-amber-800">
              {isProcessing
                ? "Open this interview to check the current feedback status."
                : "Recover your feedback without repeating the interview."}
            </p>
          </div>
        ) : score !== null ? (
          <div className="rounded-lg bg-background p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                Latest score
              </span>

              <span className="text-sm font-semibold text-primary">
                {score}/100
              </span>
            </div>

            <div
              role="progressbar"
              aria-label="Latest interview score"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={score}
              className="mt-3 h-1.5 overflow-hidden rounded-full bg-secondary"
            >
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${score}%` }}
              />
            </div>
          </div>
        ) : (
          <p className="text-sm leading-relaxed text-muted-foreground">
            {recoveryUnavailable
              ? "Open this interview to check for saved attempts."
              : "Your personalized interview is ready. Complete a session to receive feedback."}
          </p>
        )}
      </div>

      {pendingFeedback && reportUrl && (
        <Link
          href={reportUrl}
          className="mt-4 text-xs font-medium text-primary underline-offset-4 hover:underline"
        >
          View previous feedback
        </Link>
      )}

      <div className="mt-5 flex items-center gap-2 border-t border-border pt-4">
        <Button
          asChild
          variant={pendingFeedback || !feedback ? "default" : "outline"}
          className="min-w-0 flex-1"
        >
          <Link
            href={recoveryUrl ?? reportUrl ?? roomUrl}
            prefetch={false}
          >
            {actionLabel}
            <ArrowUpRight className="size-4" />
          </Link>
        </Button>

        {feedback && !pendingFeedback && (
          <Button
            variant="outline"
            size="icon"
            asChild
          >
            <Link
              href={freshUrl}
              prefetch={false}
              aria-label={`Retake ${interview.role} interview`}
              title="Retake interview"
            >
              <RotateCcw className="size-4" />
            </Link>
          </Button>
        )}

        <DeleteInterviewButton
          id={interview.id}
          role={interview.role}
          mode="interview"
        />
      </div>

    </article>
  );
}
