import Link from "next/link";

import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  ClipboardCheck,
  Clock3,
  Lightbulb,
  Minus,
  Target,
  Trophy,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import type {
  AnalyticsData,
  AnalyticsPeriod,
  ScorePoint,
} from "@/lib/analytics";

const cardClass =
  "min-w-0 rounded-xl border border-border bg-card p-5 sm:p-6";

const periods: {
  label: string;
  value: AnalyticsPeriod;
}[] = [
  { label: "7 days", value: "7" },
  { label: "30 days", value: "30" },
  { label: "90 days", value: "90" },
  { label: "All time", value: "all" },
];

function formatDuration(seconds: number) {
  if (seconds < 60) return `${seconds}s`;

  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;

  return hours > 0
    ? `${hours}h ${remaining}m`
    : `${minutes}m`;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));
}

function formatScore(value: number | null) {
  return value === null ? "—" : `${value}%`;
}

function ScoreChart({
  points,
}: {
  points: ScorePoint[];
}) {
  if (points.length === 0) {
    return (
      <div className="flex min-h-64 flex-col items-center justify-center text-center">
        <BarChart3 className="size-8 text-muted-foreground" />
        <p className="mt-4 font-medium">
          No score data yet
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Complete an interview to see your scores here.
        </p>
      </div>
    );
  }

  const width = 640;
  const height = 240;
  const left = 42;
  const right = 24;
  const top = 20;
  const bottom = 32;

  const chartWidth = width - left - right;
  const chartHeight = height - top - bottom;

  const coordinates = points.map((point, index) => ({
    ...point,
    x: points.length === 1
      ? left + chartWidth / 2
      : left + (index / (points.length - 1)) * chartWidth,
    y: top + ((100 - point.score) / 100) * chartHeight,
  }));

  const line = coordinates
    .map((point, index) =>
      `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`
    )
    .join(" ");

  const first = coordinates[0];
  const last = coordinates[coordinates.length - 1];

  const area =
    `${line} L ${last.x} ${height - bottom} ` +
    `L ${first.x} ${height - bottom} Z`;

  return (
    <div className="mt-6">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full overflow-visible"
        role="img"
        aria-label="Overall interview scores in chronological attempt order"
      >
        {[0, 25, 50, 75, 100].map((score) => {
          const y =
            top + ((100 - score) / 100) * chartHeight;

          return (
            <g key={score}>
              <line
                x1={left}
                x2={width - right}
                y1={y}
                y2={y}
                stroke="var(--border)"
                strokeDasharray="4 4"
              />
              <text
                x={left - 10}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill="var(--muted-foreground)"
              >
                {score}%
              </text>
            </g>
          );
        })}

        {points.length > 1 && (
          <>
            <path
              d={area}
              fill="var(--primary)"
              opacity="0.07"
            />
            <path
              d={line}
              fill="none"
              stroke="var(--primary)"
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </>
        )}

        {coordinates.map((point) => (
          <circle
            key={point.id}
            cx={point.x}
            cy={point.y}
            r="4"
            fill="var(--card)"
            stroke="var(--primary)"
            strokeWidth="2"
          >
            <title>
              {point.role}: {point.score}% - {formatDate(point.date)}
            </title>
          </circle>
        ))}

        <text
          x={first.x}
          y={height - 6}
          textAnchor={points.length === 1 ? "middle" : "start"}
          fontSize="11"
          fill="var(--muted-foreground)"
        >
          {formatDate(first.date)}
        </text>

        {points.length > 1 && (
          <text
            x={last.x}
            y={height - 6}
            textAnchor="end"
            fontSize="11"
            fill="var(--muted-foreground)"
          >
            {formatDate(last.date)}
          </text>
        )}
      </svg>

      {points.length === 1 && (
        <p className="mt-3 text-center text-xs text-muted-foreground">
          Complete another interview to start comparing scores.
        </p>
      )}

      <details className="mt-4 border-t border-border pt-3">
        <summary className="cursor-pointer text-xs font-medium text-muted-foreground">
          View score data
        </summary>

        <div className="mt-3 space-y-2">
          {points.map((point) => (
            <div
              key={point.id}
              className="flex items-center justify-between gap-3 text-sm"
            >
              <Link
                href={`/interview/${encodeURIComponent(point.interviewId)}/feedback?attempt=${encodeURIComponent(point.id)}`}
                className="min-w-0 break-words hover:underline"
              >
                {point.role}
                <span className="ml-2 text-xs text-muted-foreground">
                  {formatDate(point.date)}
                </span>
              </Link>

              <span className="shrink-0 font-medium tabular-nums">
                {point.score}%
              </span>
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}

export default function PerformanceAnalytics({
  data,
}: {
  data: AnalyticsData;
}) {
  const { stats, skills, activity, priorities } = data;

  const maxActivity = activity.reduce(
    (max, day) => Math.max(max, day.attempts),
    1
  );

  const weeklyAttempts = activity.reduce(
    (sum, day) => sum + day.attempts,
    0
  );

  const statistics = [
    {
      label: "Average score",
      value: formatScore(stats.averageScore),
      icon: Target,
      description: `${stats.scoredAttempts} scored attempts`,
    },
    {
      label: "Personal best",
      value: formatScore(stats.bestScore),
      icon: Trophy,
      description: "Highest recorded score",
    },
    {
      label: "Completed attempts",
      value: String(stats.totalAttempts),
      icon: ClipboardCheck,
      description: "Sessions with saved feedback",
    },
    {
      label: "Practice time",
      value: stats.hasPracticeTime
        ? formatDuration(stats.practiceSeconds)
        : "—",
      icon: Clock3,
      description: "Total recorded duration",
    },
  ];

  const ChangeIcon =
    stats.scoreChange === null || stats.scoreChange === 0
      ? Minus
      : stats.scoreChange > 0
        ? ArrowUpRight
        : ArrowDownRight;

  return (
    <section className="animate-page-enter mx-auto max-w-6xl space-y-7 pb-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-xs text-muted-foreground">
            Workspace / Analytics
          </p>

          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Your performance
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Understand your progress, one interview at a time.
          </p>
        </div>

        <Button asChild variant="outline">
          <Link href="/history">
            View history
            <ArrowRight className="size-4" />
          </Link>
        </Button>
      </header>

      <nav
        aria-label="Analytics date range"
        className="inline-flex max-w-full flex-wrap gap-1 rounded-xl border border-border bg-card p-1"
      >
        {periods.map((period) => (
          <Link
            key={period.value}
            href={`/analytics?period=${period.value}`}
            aria-current={data.period === period.value ? "page" : undefined}
            className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors sm:px-4 sm:text-sm ${
              data.period === period.value
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted"
            }`}
          >
            {period.label}
          </Link>
        ))}
      </nav>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statistics.map((stat) => (
          <article key={stat.label} className={cardClass}>
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                {stat.label}
              </p>

              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                <stat.icon className="size-5" aria-hidden="true" />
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
      </div>

      {stats.totalAttempts === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
          <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-secondary text-primary">
            <BarChart3 className="size-7" />
          </div>

          <h2 className="mt-5 text-xl font-semibold">
            {data.hasHistory
              ? "No interviews in this period"
              : "Your progress starts here"}
          </h2>

          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
            {data.hasHistory
              ? "Choose a wider date range to explore your previous performance."
              : "Complete your first interview to unlock performance analytics."}
          </p>

          <Button asChild className="mt-6">
            <Link href={data.hasHistory ? "/analytics?period=all" : "/interview"}>
              {data.hasHistory ? "View all time" : "Start practicing"}
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
      ) : (
        <>
          <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
            <article className={cardClass}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">
                    Score progression
                  </h2>

                  <p className="mt-1 text-xs text-muted-foreground">
                    Latest 20 dated, scored attempts
                  </p>
                </div>

                {stats.scoreChange !== null && (
                  <div
                    className={`inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-medium ${
                      stats.scoreChange > 0
                        ? "bg-secondary text-primary"
                        : stats.scoreChange < 0
                          ? "bg-danger-surface text-destructive"
                          : "bg-muted text-muted-foreground"
                    }`}
                  >
                    <ChangeIcon className="size-4" />
                    {stats.scoreChange > 0 ? "+" : ""}
                    {stats.scoreChange} pts
                  </div>
                )}
              </div>

              <ScoreChart points={data.scoreTrend} />

              {stats.scoreChange !== null && (
                <p className="mt-4 text-xs text-muted-foreground">
                  Score change compares the earliest and latest dated scores in the selected period.
                </p>
              )}
            </article>

            <article className={cardClass}>
              <h2 className="text-lg font-semibold">
                Skill breakdown
              </h2>

              <p className="mt-1 text-xs text-muted-foreground">
                Average scores across five skill categories
              </p>

              <div className="mt-6 space-y-5">
                {skills.map((skill) => (
                  <div key={skill.name}>
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="font-medium">
                        {skill.name}
                      </span>

                      <span className="shrink-0 font-semibold tabular-nums text-primary">
                        {formatScore(skill.averageScore)}
                      </span>
                    </div>

                    <div
                      className="mt-2 h-2 overflow-hidden rounded-full bg-muted"
                      role="meter"
                      aria-label={skill.name}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={skill.averageScore ?? undefined}
                      aria-valuetext={
                        skill.averageScore === null
                          ? "No recorded score"
                          : `${skill.averageScore} percent`
                      }
                    >
                      {skill.averageScore !== null && (
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{ width: `${skill.averageScore}%` }}
                        />
                      )}
                    </div>

                    <p className="mt-1.5 text-xs text-muted-foreground">
                      {skill.sampleSize === 0
                        ? "No recorded scores"
                        : `${skill.sampleSize} scored ${skill.sampleSize === 1 ? "attempt" : "attempts"}`}
                    </p>
                  </div>
                ))}
              </div>
            </article>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <article className={cardClass}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">
                    Practice activity
                  </h2>

                  <p className="mt-1 text-xs text-muted-foreground">
                    Last 7 calendar days (UTC)
                  </p>
                </div>

                <Activity className="size-5 text-primary" />
              </div>

              <p className="mt-5 text-2xl font-semibold tabular-nums">
                {weeklyAttempts}
                <span className="ml-2 text-sm font-normal text-muted-foreground">
                  completed {weeklyAttempts === 1 ? "attempt" : "attempts"}
                </span>
              </p>

              <div className="mt-5 grid grid-cols-7 gap-2 sm:gap-4">
                {activity.map((day) => (
                  <div
                    key={day.date}
                    className="flex min-w-0 flex-col items-center"
                  >
                    <div className="flex h-32 w-full max-w-12 flex-col justify-end">
                      <span className="mb-2 text-center text-xs tabular-nums text-muted-foreground">
                        {day.attempts}
                      </span>

                      <div
                        className={`w-full rounded-t-md ${
                          day.attempts > 0
                            ? "bg-primary"
                            : "bg-muted"
                        }`}
                        style={{
                          height: `${Math.max(
                            3,
                            (day.attempts / maxActivity) * 100
                          )}px`,
                        }}
                        title={`${day.date}: ${day.attempts} attempts`}
                      />
                    </div>

                    <span className="mt-3 text-center text-[10px] text-muted-foreground sm:text-xs">
                      {formatDate(day.date)}
                    </span>
                  </div>
                ))}
              </div>
            </article>

            <article className={cardClass}>
              <h2 className="text-lg font-semibold">
                Performance by interview type
              </h2>

              <p className="mt-1 text-xs text-muted-foreground">
                Compare your practice formats
              </p>

              <div className="mt-6 space-y-5">
                {data.typePerformance.map((item) => (
                  <div key={item.type}>
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium">
                          {item.type}
                        </p>

                        <p className="mt-1 text-xs text-muted-foreground">
                          {item.attempts} {item.attempts === 1 ? "attempt" : "attempts"}
                          {" · "}
                          {item.scoredAttempts} scored
                        </p>
                      </div>

                      <p className="font-semibold tabular-nums">
                        {formatScore(item.averageScore)}
                      </p>
                    </div>

                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
                      {item.averageScore !== null && (
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{ width: `${item.averageScore}%` }}
                        />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </article>
          </div>

          <article className={cardClass}>
            <div className="flex items-center gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
                <Lightbulb className="size-5" />
              </div>

              <div>
                <h2 className="text-lg font-semibold">
                  Improvement priorities
                </h2>

                <p className="text-xs text-muted-foreground">
                  Practice suggestions based on your recorded skill scores
                </p>
              </div>
            </div>

            {data.strongestSkills.length > 0 && (
              <div className="mt-5 rounded-lg bg-secondary p-4">
                <p className="text-xs font-medium text-primary">
                  Highest-scoring skills
                </p>

                <p className="mt-2 text-sm font-semibold">
                  {data.strongestSkills
                    .map((skill) => skill.name)
                    .join(", ")}
                </p>
              </div>
            )}

            {priorities.length > 0 ? (
              <div className="mt-5 divide-y divide-border">
                {priorities.map((priority) => (
                  <div
                    key={priority.name}
                    className="py-4 first:pt-0"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-sm font-semibold">
                        {priority.name}
                      </h3>

                      <span className="rounded-md bg-warning-surface px-2 py-1 text-xs font-medium text-warning">
                        {priority.score}%
                      </span>
                    </div>

                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {priority.advice}
                    </p>

                    <p className="mt-2 text-xs text-muted-foreground">
                      Based on {priority.sampleSize} scored {priority.sampleSize === 1 ? "attempt" : "attempts"}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-5 text-sm text-muted-foreground">
                There is not enough distinct skill-score data to identify a specific improvement priority yet.
              </p>
            )}

            <Button asChild className="mt-5">
              <Link href="/interview">
                Start practicing
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </article>
        </>
      )}

      <footer className="border-t border-border pt-5 text-xs leading-relaxed text-muted-foreground">
        Analytics are based on your saved AI-generated feedback.
        Scores are practice indicators, not hiring assessments.
        Different interview roles and difficulty levels may affect score comparisons.
        Date ranges use UTC.
      </footer>
    </section>
  );
}
