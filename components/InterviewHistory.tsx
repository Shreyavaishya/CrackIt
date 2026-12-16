"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import dayjs from "dayjs";
import {
  History,
  Search,
  Plus,
  ArrowUpRight,
  RotateCcw,
  ClipboardCheck,
  Target,
  Trophy,
  CalendarDays,
  Clock3,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import DeleteInterviewButton from "@/components/DeleteInterviewButton";
import type {
  HistoryAttempt,
  HistoryPendingAttempt,
} from "@/lib/history";

interface HistoryStats {
  totalAttempts: number;
  scoredAttempts: number;
  averageScore: number | null;
  bestScore: number | null;
  practiceSeconds: number;
  hasPracticeTime: boolean;
}

interface Props {
  attempts: HistoryAttempt[];
  pendingAttempts: HistoryPendingAttempt[];
  recoveryUnavailable: boolean;
  stats: HistoryStats;
}

const PAGE_SIZE = 8;

const selectClass =
  "h-11 w-full rounded-lg border border-border bg-card px-3 text-sm";

function formatDuration(seconds: number | null) {
  if (seconds === null) return "Not recorded";

  const minutes = Math.floor(seconds / 60);
  const remaining = seconds % 60;

  return minutes > 0
    ? `${minutes}m ${remaining}s`
    : `${remaining}s`;
}

function formatDate(value: string | null) {
  if (!value || !dayjs(value).isValid()) {
    return "Date unavailable";
  }

  return dayjs(value).format("MMM D, YYYY");
}

export default function InterviewHistory({
  attempts: completedAttempts,
  pendingAttempts,
  recoveryUnavailable,
  stats,
}: Props) {
  const attempts = useMemo(
    () => [...completedAttempts, ...pendingAttempts],
    [completedAttempts, pendingAttempts]
  );

  const pendingById = useMemo(
    () => new Map(
      pendingAttempts.map((attempt) => [
        attempt.id,
        attempt,
      ])
    ),
    [pendingAttempts]
  );

  const [attemptStatus, setAttemptStatus] =
    useState("all");

  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [level, setLevel] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);

  const types = Array.from(
    new Set(attempts.map((item) => item.type))
  ).sort();

  const levels = Array.from(
    new Set(attempts.map((item) => item.level))
  ).sort();

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return attempts
      .filter((item) => {
        const text = [
          item.role,
          item.type,
          item.level,
          ...item.techstack,
        ].join(" ").toLowerCase();

        return (
          text.includes(query) &&
          (
            attemptStatus === "all" ||
            (
              attemptStatus === "pending" &&
              pendingById.has(item.id)
            ) ||
            (
              attemptStatus === "completed" &&
              !pendingById.has(item.id)
            )
          ) &&
          (type === "all" || item.type === type) &&
          (level === "all" || item.level === level)
        );
      })
      .sort((a, b) => {
        if (sort === "highest" || sort === "lowest") {
          if (a.totalScore === null && b.totalScore !== null) return 1;
          if (b.totalScore === null && a.totalScore !== null) return -1;

          if (a.totalScore !== null && b.totalScore !== null) {
            const difference = sort === "highest"
              ? b.totalScore - a.totalScore
              : a.totalScore - b.totalScore;

            if (difference !== 0) return difference;
          }
        }

        if (!a.createdAt && b.createdAt) return 1;
        if (!b.createdAt && a.createdAt) return -1;

        const first = a.createdAt ? Date.parse(a.createdAt) : 0;
        const second = b.createdAt ? Date.parse(b.createdAt) : 0;

        return (
          (sort === "oldest" ? first - second : second - first) ||
          a.id.localeCompare(b.id)
        );
      });
  }, [
    attempts,
    search,
    type,
    level,
    sort,
    attemptStatus,
    pendingById,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const visible = filtered.slice(start, start + PAGE_SIZE);

  function clearFilters() {
    setSearch("");
    setAttemptStatus("all");
    setType("all");
    setLevel("all");
    setSort("newest");
    setPage(1);
  }

  const statistics = [
    {
      label: "Completed attempts",
      value: stats.totalAttempts,
      icon: ClipboardCheck,
    },
    {
      label: "Average score",
      value: stats.averageScore === null
        ? "—"
        : `${stats.averageScore}%`,
      icon: Target,
    },
    {
      label: "Best score",
      value: stats.bestScore === null
        ? "—"
        : `${stats.bestScore}%`,
      icon: Trophy,
    },
  ];

  return (
    <section className="animate-page-enter mx-auto max-w-6xl space-y-7 pb-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-xs text-muted-foreground">
            Workspace / History
          </p>

          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Interview history
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Revisit your interviews and learn from every attempt.
          </p>
        </div>

        <Button asChild>
          <Link href="/interview">
            <Plus className="size-4" />
            New interview
          </Link>
        </Button>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        {statistics.map((stat) => (
          <article
            key={stat.label}
            className="rounded-xl border border-border bg-card p-5"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                {stat.label}
              </p>

              <div className="flex size-10 items-center justify-center rounded-lg bg-secondary text-primary">
                <stat.icon className="size-5" />
              </div>
            </div>

            <p className="mt-4 text-3xl font-semibold tabular-nums">
              {stat.value}
            </p>
          </article>
        ))}
      </div>

      {recoveryUnavailable && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
        >
          <AlertCircle className="mt-0.5 size-5 shrink-0" />

          <div>
            <p className="font-medium">
              Pending feedback is temporarily unavailable.
            </p>

            <p className="mt-1">
              Your completed reports remain accessible.
              Refresh this page to check for saved attempts again.
            </p>
          </div>
        </div>
      )}

      {attempts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
          <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-secondary text-primary">
            <History className="size-7" />
          </div>

          <h2 className="mt-5 text-xl font-semibold">
            Your history starts here.
          </h2>

          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
            Complete your first mock interview to unlock
            personalized feedback and track your progress.
          </p>

          <Button asChild className="mt-6">
            <Link href="/interview">
              Create an interview
              <ArrowUpRight className="size-4" />
            </Link>
          </Button>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {[
              {
                value: "all",
                label: `All attempts (${attempts.length})`,
              },
              {
                value: "completed",
                label: `Completed (${completedAttempts.length})`,
              },
              {
                value: "pending",
                label: recoveryUnavailable
                  ? "Pending feedback (unavailable)"
                  : `Pending feedback (${pendingAttempts.length})`,
              },
            ].map((option) => (
              <Button
                key={option.value}
                type="button"
                size="sm"
                variant={
                  attemptStatus === option.value
                    ? "default"
                    : "outline"
                }
                aria-pressed={
                  attemptStatus === option.value
                }
                onClick={() => {
                  setAttemptStatus(option.value);
                  setPage(1);
                }}
              >
                {option.label}
              </Button>
            ))}
          </div>

          <div className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 xl:grid-cols-4">
            <div>
              <label htmlFor="history-search" className="mb-2 block text-xs font-medium">
                Search
              </label>

              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                <Input
                  id="history-search"
                  type="search"
                  value={search}
                  placeholder="Role or technology..."
                  className="h-11 pl-9"
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                />
              </div>
            </div>

            <div>
              <label htmlFor="history-type" className="mb-2 block text-xs font-medium">
                Interview type
              </label>

              <select
                id="history-type"
                className={selectClass}
                value={type}
                onChange={(event) => {
                  setType(event.target.value);
                  setPage(1);
                }}
              >
                <option value="all">All types</option>
                {types.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="history-level" className="mb-2 block text-xs font-medium">
                Experience
              </label>

              <select
                id="history-level"
                className={selectClass}
                value={level}
                onChange={(event) => {
                  setLevel(event.target.value);
                  setPage(1);
                }}
              >
                <option value="all">All levels</option>
                {levels.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="history-sort" className="mb-2 block text-xs font-medium">
                Sort by
              </label>

              <select
                id="history-sort"
                className={selectClass}
                value={sort}
                onChange={(event) => {
                  setSort(event.target.value);
                  setPage(1);
                }}
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="highest">Highest score</option>
                <option value="lowest">Lowest score</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <p role="status" className="text-sm text-muted-foreground">
              {filtered.length} of {attempts.length} attempts
            </p>

            <Button variant="ghost" size="sm" onClick={clearFilters}>
              Clear filters
            </Button>
          </div>

          {visible.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
              <Search className="mx-auto size-7 text-muted-foreground" />

              <h2 className="mt-4 text-lg font-semibold">
                No matching interviews
              </h2>

              <p className="mt-2 text-sm text-muted-foreground">
                Try another search or clear your filters.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {visible.map((attempt) => {
                const pending = pendingById.get(attempt.id);
                const interviewUrl =
                  `/interview/${encodeURIComponent(attempt.interviewId)}`;

                const reportUrl =
                  `${interviewUrl}/feedback?attempt=${encodeURIComponent(attempt.id)}`;

                return (
                  <article
                    key={attempt.id}
                    className="interactive-card rounded-xl border border-border bg-card p-5"
                  >
                    <div className="flex flex-col gap-5 lg:flex-row lg:items-center">
                      <div className="flex min-w-0 flex-1 items-start gap-4">
                        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
                          {pending ? (
                            <RefreshCw className="size-5" />
                          ) : (
                            <ClipboardCheck className="size-5" />
                          )}
                        </div>

                        <div className="min-w-0">
                          <h3 className="break-words text-base font-semibold">
                            {attempt.role}
                          </h3>

                          <p className="mt-1 text-sm text-muted-foreground">
                            {attempt.level} &middot; {attempt.type}
                          </p>

                          {pending && (
                            <span className="mt-2 inline-flex rounded-md bg-amber-50 px-2 py-1 text-xs font-medium text-amber-800">
                              {pending.recoveryStatus === "processing"
                                ? "Feedback processing"
                                : "Feedback pending"}
                            </span>
                          )}

                          <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1.5">
                              <CalendarDays className="size-3.5" />
                              {formatDate(attempt.createdAt)}
                            </span>

                            <span className="flex items-center gap-1.5">
                              <Clock3 className="size-3.5" />
                              {formatDuration(attempt.durationSeconds)}
                            </span>
                          </div>

                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {attempt.techstack.slice(0, 4).map((item, index) => (
                              <span
                                key={`${item}-${index}`}
                                className="max-w-full break-words rounded-md border border-border px-2 py-1 text-xs text-muted-foreground"
                              >
                                {item}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4 lg:border-0 lg:pt-0">
                        {pending ? (
                          <div>
                            <p className="text-sm font-medium">
                              Answers saved
                            </p>

                            <p className="mt-1 text-xs text-muted-foreground">
                              No new interview required.
                            </p>
                          </div>
                        ) : (
                        <div>
                          <p className="text-xs text-muted-foreground">
                            Overall score
                          </p>

                          <p className="mt-1 text-xl font-semibold tabular-nums text-primary">
                            {attempt.totalScore === null
                              ? "—"
                              : `${attempt.totalScore}%`}
                          </p>
                        </div>

                        )}

                        <div className="flex flex-wrap gap-2">
                          {pending ? (
                            <>
                              <Button asChild>
                                <Link
                                  prefetch={false}
                                  href={`${interviewUrl}?recover=${encodeURIComponent(pending.recoveryAttemptId)}`}
                                >
                                  <RefreshCw className="size-4" />

                                  {pending.recoveryStatus === "processing"
                                    ? "Check status"
                                    : "Recover feedback"}
                                </Link>
                              </Button>

                              {pending.recoveryStatus === "retryable" && (
                                <DeleteInterviewButton
                                  id={attempt.id}
                                  role={attempt.role}
                                  mode="pending"
                                  interviewId={attempt.interviewId}
                                  attemptId={pending.recoveryAttemptId}
                                />
                              )}
                            </>
                          ) : (
                            <>
                          <Button asChild variant="outline" size="icon">
                            <Link
                              href={`${interviewUrl}?fresh=1`}
                              prefetch={false}
                              aria-label={`Retake ${attempt.role}`}
                              title="Retake interview"
                            >
                              <RotateCcw className="size-4" />
                            </Link>
                          </Button>

                          <Button asChild>
                            <Link href={reportUrl}>
                              View report
                              <ArrowUpRight className="size-4" />
                            </Link>
                          </Button>

                          <DeleteInterviewButton
                            id={attempt.id}
                            role={attempt.role}
                            mode="attempt"
                          />
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {totalPages > 1 && (
            <nav
              aria-label="History pagination"
              className="flex flex-wrap items-center justify-between gap-4"
            >
              <p className="text-xs text-muted-foreground">
                Showing {start + 1}–{Math.min(start + PAGE_SIZE, filtered.length)} of {filtered.length}
              </p>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  disabled={currentPage === 1}
                  aria-label="Previous page"
                  onClick={() => setPage(currentPage - 1)}
                >
                  <ChevronLeft className="size-4" />
                </Button>

                <span aria-live="polite" className="px-2 text-sm">
                  {currentPage} / {totalPages}
                </span>

                <Button
                  variant="outline"
                  size="icon"
                  disabled={currentPage === totalPages}
                  aria-label="Next page"
                  onClick={() => setPage(currentPage + 1)}
                >
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </nav>
          )}
        </>
      )}

      <footer className="border-t border-border pt-5 text-xs text-muted-foreground">
        Your interview history is private to your account.
        Each completed attempt has its own performance report.
      </footer>
    </section>
  );
}
