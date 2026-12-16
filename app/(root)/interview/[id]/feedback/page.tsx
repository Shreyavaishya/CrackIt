import dayjs from "dayjs";
import Link from "next/link";
import { redirect } from "next/navigation";

import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Lightbulb,
  RotateCcw,
  Target,
  TrendingUp,
} from "lucide-react";

import {
  getFeedbackById,
  getFeedbackByInterviewId,
  getInterviewById,
} from "@/lib/actions/general.action";

import { getCurrentUser } from "@/lib/actions/auth.action";

type FeedbackPageProps = {
  params: Promise<{
    id: string;
  }>;

  searchParams: Promise<{
    attempt?: string | string[];
  }>;
};

function normalizeScore(score: number) {
  return Number.isFinite(score)
    ? Math.max(0, Math.min(100, score))
    : 0;
}

function getScoreLabel(score: number) {
  if (score >= 85) return "Excellent performance";
  if (score >= 70) return "Good performance";
  if (score >= 50) return "Developing skills";

  return "Needs more practice";
}

function ScoreRing({ score }: { score: number }) {
  const value = normalizeScore(score);
  const circumference = 2 * Math.PI * 52;

  return (
    <div
      className="relative size-36 shrink-0"
      role="img"
      aria-label={`Overall score ${value} out of 100`}
    >
      <svg
        viewBox="0 0 120 120"
        className="size-full -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx="60"
          cy="60"
          r="52"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.08"
          strokeWidth="8"
        />

        <circle
          cx="60"
          cy="60"
          r="52"
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={
            circumference * (1 - value / 100)
          }
          className="text-emerald-500"
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-semibold tabular-nums">
          {value}
        </span>

        <span className="text-xs opacity-60">
          out of 100
        </span>
      </div>
    </div>
  );
}

function ScoreBar({ score }: { score: number }) {
  const value = normalizeScore(score);

  return (
    <div
      className="h-2 overflow-hidden rounded-full bg-current/5"
      role="progressbar"
      aria-label="Category score"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
    >
      <div
        className="h-full rounded-full bg-emerald-600"
        style={{ width: `${value}%` }}
      />
    </div>
  );
}

function FeedbackList({
  title,
  items,
  variant,
}: {
  title: string;
  items: string[];
  variant: "strength" | "improvement";
}) {
  const Icon =
    variant === "strength"
      ? CheckCircle2
      : TrendingUp;

  return (
    <section className="space-y-4 rounded-2xl border border-current/10 p-6">
      <div className="flex items-center gap-3">
        <Icon
          className={`size-5 ${
            variant === "strength"
              ? "text-emerald-500"
              : "text-amber-500"
          }`}
        />

        <h2 className="text-lg font-semibold">
          {title}
        </h2>
      </div>

      {items.length === 0 ? (
        <p className="text-sm opacity-60">
          No specific observations available.
        </p>
      ) : (
        <ul className="space-y-3">
          {items.map((item, index) => (
            <li
              key={index}
              className="flex items-start gap-3 text-sm leading-relaxed"
            >
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-current/40" />

              <span className="opacity-80">
                {item}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default async function FeedbackPage({
  params,
  searchParams,
}: FeedbackPageProps) {
  const { id } = await params;

  const { attempt } = await searchParams;

  const user = await getCurrentUser();

  if (!user) redirect("/sign-in");

  const interview = await getInterviewById(id);

  if (!interview) redirect("/dashboard");

  const feedback =
    attempt !== undefined
      ? typeof attempt === "string"
        ? await getFeedbackById(attempt, id)
        : null
      : await getFeedbackByInterviewId({
          id,
          interviewId: id,
          userId: user.id,
        });

  if (!feedback) {
    return (
      <section className="mx-auto flex max-w-xl flex-col items-center gap-5 py-16 text-center">
        <div className="flex size-16 items-center justify-center rounded-2xl bg-current/5">
          <ClipboardCheck className="size-7 opacity-60" />
        </div>

        <h1 className="text-2xl font-semibold">
          Feedback unavailable
        </h1>

        <p className="text-sm leading-relaxed opacity-70">
          This report does not exist, is not available to
          your account, or has not been generated yet.
        </p>

        <div className="flex flex-wrap justify-center gap-3">
          <Link
            href="/dashboard"
            className="rounded-xl border border-current/15 px-5 py-3 text-sm"
          >
            Dashboard
          </Link>

          <Link
            href={`/interview/${id}`}
            className="rounded-xl bg-emerald-700 px-5 py-3 text-sm font-medium text-white"
          >
            Take interview
          </Link>
        </div>
      </section>
    );
  }

  const score = normalizeScore(feedback.totalScore);

  return (
    <section className=" animate-page-enter mx-auto flex w-full max-w-5xl flex-col gap-6 pb-12">
      <Link
        href="/dashboard"
        className="flex w-fit items-center gap-2 text-sm opacity-70 transition-opacity hover:opacity-100"
      >
        <ArrowLeft className="size-4" />
        Back to dashboard
      </Link>

      <header className="space-y-3">
        <p className="text-xs font-medium uppercase tracking-widest text-emerald-500">
          Performance report
        </p>

        <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
          {interview.role}
        </h1>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm opacity-60">
          <span>{interview.level}</span>

          <span>{interview.type} interview</span>

          <span className="flex items-center gap-2">
            <CalendarDays className="size-4" />

            {feedback.createdAt &&
            dayjs(feedback.createdAt).isValid()
              ? dayjs(feedback.createdAt).format(
                  "MMM D, YYYY"
                )
              : "Date unavailable"}
          </span>

          {typeof feedback.durationSeconds === "number" && (
            <span className="flex items-center gap-2">
              <Clock3 className="size-4" />

              {Math.floor(feedback.durationSeconds / 60)}m{" "}
              {feedback.durationSeconds % 60}s
            </span>
          )}
        </div>
      </header>

      <section className="flex flex-col items-center gap-6 rounded-2xl border border-current/10 p-6 sm:flex-row md:p-8">
        <ScoreRing score={score} />

        <div className="flex-1 space-y-3">
          <p className="text-xs font-medium uppercase tracking-wide opacity-60">
            Overall performance
          </p>

          <h2 className="text-2xl font-semibold">
            {getScoreLabel(score)}
          </h2>

          <p className="text-sm leading-relaxed opacity-80">
            {feedback.finalAssessment}
          </p>
        </div>
      </section>

      <section className="space-y-6 rounded-2xl border border-current/10 p-6">
        <div className="flex items-center gap-3">
          <Target className="size-5 text-emerald-500" />

          <h2 className="text-lg font-semibold">
            Skill breakdown
          </h2>
        </div>

        <div className="space-y-6">
          {feedback.categoryScores?.map(
            (category, index) => (
              <div
                key={`${category.name}-${index}`}
                className="space-y-2"
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-medium">
                    {category.name}
                  </h3>

                  <span className="text-sm font-semibold tabular-nums">
                    {normalizeScore(category.score)}/100
                  </span>
                </div>

                <ScoreBar score={category.score} />

                <p className="text-sm leading-relaxed opacity-70">
                  {category.comment}
                </p>
              </div>
            )
          )}
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <FeedbackList
          title="Your strengths"
          items={feedback.strengths ?? []}
          variant="strength"
        />

        <FeedbackList
          title="Areas for improvement"
          items={feedback.areasForImprovement ?? []}
          variant="improvement"
        />
      </div>

      {!!feedback.questionAnalysis?.length && (
        <section className="space-y-4">
          <div className="space-y-1">
            <h2 className="text-xl font-semibold">
              Question-by-question analysis
            </h2>

            <p className="text-sm opacity-60">
              Understand your answers and learn how
              to improve them.
            </p>
          </div>

          {feedback.questionAnalysis.map(
            (question, index) => (
              <details
                key={index}
                className="group overflow-hidden rounded-2xl border border-current/10"
                open={index === 0}
              >
                <summary className="flex cursor-pointer list-none items-start justify-between gap-4 p-5 transition-colors hover:bg-current/5">
                  <div className="space-y-2">
                    <p className="text-xs font-medium uppercase tracking-wider opacity-50">
                      Question {String(index + 1).padStart(2, "0")}
                    </p>

                    <h3 className="text-base font-medium">
                      {question.question}
                    </h3>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <span className="text-sm font-semibold tabular-nums text-emerald-500">
                      {normalizeScore(question.score)}/100
                    </span>

                    <ArrowUpRight className="size-4 opacity-50 transition-transform group-open:rotate-90" />
                  </div>
                </summary>

                <div className="space-y-5 border-t border-current/10 p-5">
                  <div className="space-y-2">
                    <h4 className="text-xs font-medium uppercase tracking-wide opacity-50">
                      Your answer
                    </h4>

                    <p className="whitespace-pre-wrap text-sm leading-relaxed opacity-80">
                      {question.candidateAnswer ||
                        "No answer was recorded."}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <h4 className="text-xs font-medium uppercase tracking-wide opacity-50">
                      Feedback
                    </h4>

                    <p className="whitespace-pre-wrap text-sm leading-relaxed opacity-80">
                      {question.feedback}
                    </p>
                  </div>

                  <div className="space-y-3 rounded-xl border border-emerald-500/15 bg-emerald-500/5 p-4">
                    <div className="flex items-center gap-2">
                      <Lightbulb className="size-4 text-emerald-500" />

                      <h4 className="text-sm font-medium">
                        Suggested improved answer
                      </h4>
                    </div>

                    <p className="whitespace-pre-wrap text-sm leading-relaxed opacity-80">
                      {question.suggestedAnswer}
                    </p>
                  </div>
                </div>
              </details>
            )
          )}
        </section>
      )}

      {!!feedback.nextSteps?.length && (
        <section className="space-y-5 rounded-2xl border border-current/10 p-6">
          <div className="flex items-center gap-3">
            <Lightbulb className="size-5 text-emerald-500" />

            <h2 className="text-lg font-semibold">
              Your next steps
            </h2>
          </div>

          <ol className="space-y-4">
            {feedback.nextSteps.map((step, index) => (
              <li
                key={index}
                className="flex items-start gap-3"
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-xs font-semibold text-emerald-500">
                  {index + 1}
                </span>

                <p className="pt-1 text-sm leading-relaxed opacity-80">
                  {step}
                </p>
              </li>
            ))}
          </ol>
        </section>
      )}

      <p className="text-center text-xs leading-relaxed opacity-50">
        AI-generated feedback is intended for interview
        practice. Scores are based on the available transcript
        and are not a definitive hiring assessment.
      </p>

      <div className="flex flex-wrap justify-center gap-3">
        <Link
          href="/dashboard"
          className="flex items-center gap-2 rounded-xl border border-current/15 px-5 py-3 text-sm font-medium transition-colors hover:bg-current/5"
        >
          <ArrowLeft className="size-4" />
          Dashboard
        </Link>

        <Link
          href={`/interview/${encodeURIComponent(id)}?fresh=1`}
          prefetch={false}
          className="flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-emerald-800"
        >
          <RotateCcw className="size-4" />
          Retake interview
        </Link>
      </div>
    </section>
  );
}
