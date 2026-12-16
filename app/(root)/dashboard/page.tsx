
import Link from "next/link";
import {
  ArrowUpRight,
  AudioLines,
  ClipboardCheck,
  Target,
  Clock3,
  Plus,
  Mic,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import InterviewCard from "@/components/InterviewCard";
import { getDashboardData } from "@/lib/dashboard";

function formatPracticeTime(seconds: number) {
  if (seconds === 0) return "0 min";
  if (seconds < 60) return "< 1 min";

  const minutes = Math.floor(seconds / 60);

  if (minutes < 60) {
    return `${minutes} min`;
  }

  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;

  return remaining
    ? `${hours}h ${remaining}m`
    : `${hours}h`;
}

const waveform = [
  12, 24, 40, 28, 56, 72, 38, 24,
  62, 88, 48, 32, 70, 96, 56, 38,
  80, 58, 32, 46, 66, 42, 26, 14,
];

const INTERVIEWS_PER_PAGE = 6;

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string | string[];
  }>;
}) {
  const [{ user, interviews, stats, recoveryUnavailable }, params] =
    await Promise.all([
      getDashboardData(),
      searchParams,
    ]);

  const rawPage =
    typeof params.page === "string"
      ? params.page
      : "1";

  const requestedPage = /^\d+$/.test(rawPage)
    ? Number(rawPage)
    : 1;

  const totalPages = Math.max(
    1,
    Math.ceil(interviews.length / INTERVIEWS_PER_PAGE)
  );

  const currentPage = Number.isSafeInteger(requestedPage)
    ? Math.min(totalPages, Math.max(1, requestedPage))
    : 1;

  const startIndex =
    (currentPage - 1) * INTERVIEWS_PER_PAGE;

  const visibleInterviews = interviews.slice(
    startIndex,
    startIndex + INTERVIEWS_PER_PAGE
  );

  const firstName =
    user.name.trim().split(/\s+/)[0] || "Candidate";

  const statistics = [
    {
      label: "Completed sessions",
      value: String(stats.completedAttempts),
      description: "Interviews with feedback",
      icon: ClipboardCheck,
    },
    {
      label: "Average score",
      value:
        stats.averageScore !== null
          ? `${stats.averageScore}%`
          : "—",
      description:
        stats.averageScore !== null
          ? "Across scored attempts"
          : "Complete your first interview",
      icon: Target,
    },
    {
      label: "Practice time",
      value: stats.hasPracticeTime
        ? formatPracticeTime(stats.practiceSeconds)
        : "—",
      description: "Recorded session duration",
      icon: Clock3,
    },
  ];

  return (
    <div className="space-y-8 animate-page-enter">

      {/* Page header */}
      <header>
        <p className="text-xs font-medium text-muted-foreground">
          Workspace / Overview
        </p>

        <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
              Welcome back, {firstName}.
            </h1>

            <p className="mt-2 text-sm text-muted-foreground sm:text-base">
              Every practice session is a step forward.
            </p>
          </div>

          <Button variant="outline" asChild>
            <Link href="/interview">
              <Plus className="size-4" />
              New interview
            </Link>
          </Button>
        </div>
      </header>

      {/* Main action */}
      <section className="relative overflow-hidden rounded-2xl bg-primary p-6 text-primary-foreground sm:p-9">

        <div className="relative z-10 max-w-lg">
          <div className="mb-4 flex items-center gap-2 text-xs font-medium text-white/80">
            <AudioLines className="size-4" />
            Your practice space
          </div>

          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Ready for your next interview?
          </h2>

          <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/80">
            Create a personalized practice session
            and prepare for your next opportunity.
          </p>

          <Button
            asChild
            size="lg"
            className="mt-6 bg-white text-primary hover:bg-white/90"
          >
            <Link href="/interview">
              Start interview
              <ArrowUpRight className="size-4" />
            </Link>
          </Button>
        </div>

        <div
          aria-hidden="true"
          className="absolute bottom-0 right-8 top-0 hidden items-center gap-1.5 opacity-60 xl:flex"
        >
          {waveform.map((height, index) => (
            <span
              key={index}
              className="w-1.5 rounded-full bg-white/70"
              style={{ height: `${height}px` }}
            />
          ))}
        </div>

      </section>

      {/* Actual user statistics */}
      <section
        aria-label="Practice statistics"
        className="grid gap-4 sm:grid-cols-3"
      >
        {statistics.map((stat) => (
          <article
            key={stat.label}
            className="rounded-xl border border-border bg-card p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-muted-foreground">
                {stat.label}
              </p>

              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                <stat.icon
                  className="size-[18px]"
                  strokeWidth={1.8}
                />
              </div>
            </div>

            <p className="mt-4 text-3xl font-semibold tracking-tight tabular-nums">
              {stat.value}
            </p>

            <p className="mt-2 text-xs text-muted-foreground">
              {stat.description}
            </p>
          </article>
        ))}
      </section>

      {/* Interview library */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
              Your interviews
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Continue practicing or review your feedback.
            </p>
          </div>

          <span className="shrink-0 text-xs text-muted-foreground">
            {stats.totalInterviews}{" "}
            {stats.totalInterviews === 1
              ? "interview"
              : "interviews"}
          </span>
        </div>

        {recoveryUnavailable && (
          <p
            role="status"
            className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          >
            Saved feedback status is temporarily unavailable.
            Open an interview to check its recovery status,
            or refresh this page to try again.
          </p>
        )}

        {interviews.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {visibleInterviews.map(({ interview, feedback, pendingFeedback }) => (
              <InterviewCard
                key={interview.id}
                interview={interview}
                feedback={feedback}
                pendingFeedback={pendingFeedback}
                recoveryUnavailable={recoveryUnavailable}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-card px-6 py-14 text-center">

            <div className="flex size-14 items-center justify-center rounded-2xl bg-secondary text-primary">
              <Mic className="size-6" strokeWidth={1.7} />
            </div>

            <h3 className="mt-5 text-lg font-semibold">
              Your practice journey starts here.
            </h3>

            <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
              Create your first personalized interview
              to start building confidence and tracking
              your progress.
            </p>

            <Button asChild className="mt-6">
              <Link href="/interview">
                Create your first interview
                <ArrowUpRight className="size-4" />
              </Link>
            </Button>

          </div>
        )}

        {totalPages > 1 && (
          <nav
            aria-label="Interview pagination"
            className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5"
          >
            <p className="text-xs text-muted-foreground">
              Showing {startIndex + 1}–
              {Math.min(
                startIndex + INTERVIEWS_PER_PAGE,
                interviews.length
              )}{" "}
              of {interviews.length} interviews
            </p>

            <div className="flex flex-wrap items-center gap-3">
              {currentPage > 1 ? (
                <Button variant="outline" size="sm" asChild>
                  <Link
                    href={`/dashboard?page=${currentPage - 1}`}
                    prefetch={false}
                  >
                    Previous
                  </Link>
                </Button>
              ) : (
                <Button variant="outline" size="sm" disabled>
                  Previous
                </Button>
              )}

              <span
                aria-current="page"
                className="text-xs tabular-nums text-muted-foreground"
              >
                Page {currentPage} of {totalPages}
              </span>

              {currentPage < totalPages ? (
                <Button variant="outline" size="sm" asChild>
                  <Link
                    href={`/dashboard?page=${currentPage + 1}`}
                    prefetch={false}
                  >
                    Next
                  </Link>
                </Button>
              ) : (
                <Button variant="outline" size="sm" disabled>
                  Next
                </Button>
              )}
            </div>
          </nav>
        )}
      </section>

      <footer className="border-t border-border py-5">
        <p className="text-xs text-muted-foreground">
          Practice at your own pace. Progress takes time.
        </p>
      </footer>

    </div>
  );
}
