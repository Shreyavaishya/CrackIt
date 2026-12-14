import "server-only";

import {
  getHistoryAttempts,
  type HistoryAttempt,
  type SkillName,
} from "@/lib/history";

import { feedbackCategories } from "@/lib/schemas/feedback";

export type AnalyticsPeriod = "all" | "7" | "30" | "90";

export interface SkillPerformance {
  name: SkillName;
  averageScore: number | null;
  sampleSize: number;
}

export interface ScorePoint {
  id: string;
  interviewId: string;
  role: string;
  date: string;
  score: number;
}

export interface ActivityPoint {
  date: string;
  attempts: number;
  practiceSeconds: number;
}

export interface TypePerformance {
  type: string;
  attempts: number;
  averageScore: number | null;
  scoredAttempts: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function average(values: number[]): number | null {
  if (values.length === 0) {
    return null;
  }

  return Math.round(
    values.reduce((sum, value) => sum + value, 0) /
      values.length
  );
}

function getUtcDay(date: Date): number {
  return Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate()
  );
}

export function normalizeAnalyticsPeriod(
  value: unknown
): AnalyticsPeriod {
  if (
    value === "7" ||
    value === "30" ||
    value === "90"
  ) {
    return value;
  }

  return "all";
}

function filterByPeriod(
  attempts: HistoryAttempt[],
  period: AnalyticsPeriod,
  now: Date
): HistoryAttempt[] {
  if (period === "all") {
    return attempts;
  }

  const cutoff =
    getUtcDay(now) -
    (Number(period) - 1) * DAY_MS;

  return attempts.filter((attempt) => {
    if (!attempt.createdAt) {
      return false;
    }

    const timestamp = Date.parse(attempt.createdAt);

    return (
      Number.isFinite(timestamp) &&
      timestamp >= cutoff &&
      timestamp <= now.getTime()
    );
  });
}

function calculateSkills(
  attempts: HistoryAttempt[]
): SkillPerformance[] {
  const totals = new Map<
    SkillName,
    { sum: number; count: number }
  >();

  for (const attempt of attempts) {
    for (const skill of attempt.categoryScores ?? []) {
      const total = totals.get(skill.name) ?? {
        sum: 0,
        count: 0,
      };

      total.sum += skill.score;
      total.count += 1;

      totals.set(skill.name, total);
    }
  }

  return feedbackCategories.map((name) => {
    const total = totals.get(name);

    return {
      name,
      averageScore: total
        ? Math.round(total.sum / total.count)
        : null,
      sampleSize: total?.count ?? 0,
    };
  });
}
function calculateScoreTrend(
  attempts: HistoryAttempt[]
): ScorePoint[] {
  const points: ScorePoint[] = [];

  for (const attempt of attempts) {
    if (
      attempt.totalScore === null ||
      !attempt.createdAt
    ) {
      continue;
    }

    points.push({
      id: attempt.id,
      interviewId: attempt.interviewId,
      role: attempt.role,
      date: attempt.createdAt,
      score: attempt.totalScore,
    });
  }

  return points.sort(
    (a, b) =>
      Date.parse(a.date) - Date.parse(b.date) ||
      a.id.localeCompare(b.id)
  );
}

function calculateActivity(
  attempts: HistoryAttempt[],
  now: Date
): ActivityPoint[] {
  const today = getUtcDay(now);

  const activity = Array.from(
    { length: 7 },
    (_, index): ActivityPoint => ({
      date: new Date(
        today - (6 - index) * DAY_MS
      ).toISOString().slice(0, 10),

      attempts: 0,
      practiceSeconds: 0,
    })
  );

  const activityMap = new Map(
    activity.map((day) => [day.date, day])
  );

  for (const attempt of attempts) {
    if (!attempt.createdAt) {
      continue;
    }

    const date = attempt.createdAt.slice(0, 10);
    const day = activityMap.get(date);

    if (day) {
      day.attempts += 1;
      day.practiceSeconds += attempt.durationSeconds ?? 0;
    }
  }

  return activity;
}

function calculateTypePerformance(
  attempts: HistoryAttempt[]
): TypePerformance[] {
  const groups = new Map<
    string,
    {
      attempts: number;
      scoreSum: number;
      scoredAttempts: number;
    }
  >();

  for (const attempt of attempts) {
    const type = attempt.type;

    const group = groups.get(type) ?? {
      attempts: 0,
      scoreSum: 0,
      scoredAttempts: 0,
    };

    group.attempts += 1;

    if (attempt.totalScore !== null) {
      group.scoreSum += attempt.totalScore;
      group.scoredAttempts += 1;
    }

    groups.set(type, group);
  }

  return Array.from(
    groups.entries(),
    ([type, group]) => ({
      type,
      attempts: group.attempts,
      averageScore: group.scoredAttempts > 0
        ? Math.round(
            group.scoreSum / group.scoredAttempts
          )
        : null,
      scoredAttempts: group.scoredAttempts,
    })
  ).sort(
    (a, b) =>
      b.attempts - a.attempts ||
      a.type.localeCompare(b.type)
  );
}
function calculateScoreChange(
  trend: ScorePoint[]
): number | null {
  if (trend.length < 2) {
    return null;
  }

  const first = trend[0].score;
  const latest = trend[trend.length - 1].score;

  return Math.round(
    (latest - first) * 10
  ) / 10;
}

const skillAdvice: Record<SkillName, string> = {
  "Communication Skills":
    "Practice explaining your reasoning aloud using short, structured answers.",

  "Technical Knowledge":
    "Review core concepts and practice explaining them with practical examples.",

  "Problem Solving":
    "Break problems into smaller steps and explain your approach before solving them.",

  "Answer Relevance":
    "Address the question directly before adding supporting details or examples.",

  "Confidence and Clarity":
    "Practice concise answers with clear wording and avoid unnecessary filler.",
};

export async function getAnalyticsData(
  period: AnalyticsPeriod = "all"
) {
  const now = new Date();

  const allAttempts =
    await getHistoryAttempts({
      includeSkills: true,
    });

  const attempts = filterByPeriod(
    allAttempts,
    period,
    now
  );

  const scores = attempts
    .map((attempt) => attempt.totalScore)
    .filter(
      (score): score is number => score !== null
    );

  const durations = attempts
    .map((attempt) => attempt.durationSeconds)
    .filter(
      (duration): duration is number =>
        duration !== null
    );

  const skills = calculateSkills(attempts);
  const scoreTrend = calculateScoreTrend(attempts);

  const rankedSkills = skills
    .filter(
      (
        skill
      ): skill is SkillPerformance & {
        averageScore: number;
      } => skill.averageScore !== null
    )
    .sort(
      (a, b) =>
        b.averageScore - a.averageScore ||
        a.name.localeCompare(b.name)
    );

  const highestScore =
    rankedSkills[0]?.averageScore ?? null;

  const lowestScore =
    rankedSkills[rankedSkills.length - 1]
      ?.averageScore ?? null;

  const hasDistinctSkills =
    rankedSkills.length >= 2 &&
    highestScore !== lowestScore;

  const strongestSkills = hasDistinctSkills
    ? rankedSkills.filter(
        (skill) => skill.averageScore === highestScore
      )
    : [];

  const weakestSkills = hasDistinctSkills
    ? rankedSkills.filter(
        (skill) => skill.averageScore === lowestScore
      )
    : [];

  const priorities = weakestSkills.map((skill) => ({
    name: skill.name,
    score: skill.averageScore,
    sampleSize: skill.sampleSize,
    advice: skillAdvice[skill.name],
  }));

  return {
    period,

    hasHistory: allAttempts.length > 0,

    stats: {
      totalAttempts: attempts.length,

      scoredAttempts: scores.length,

      averageScore: average(scores),

      bestScore: scores.length
        ? scores.reduce(
            (best, score) => Math.max(best, score),
            0
          )
        : null,

      latestScore:
        scoreTrend[scoreTrend.length - 1]?.score ?? null,

      scoreChange: calculateScoreChange(scoreTrend),

      practiceSeconds: durations.reduce(
        (sum, duration) => sum + duration,
        0
      ),

      hasPracticeTime: durations.length > 0,
    },

    skills,

    scoreTrend: scoreTrend.slice(-20),

    activity: calculateActivity(attempts, now),

    typePerformance: calculateTypePerformance(attempts),

    strongestSkills,

    weakestSkills,

    priorities,
  };
}

export type AnalyticsData = Awaited<
  ReturnType<typeof getAnalyticsData>
>;
